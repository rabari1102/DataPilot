import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue, Job } from 'bull';
import { OcrService } from '../modules/extraction/ocr/ocr.service';
import { GptExtractionService } from '../modules/extraction/llm/gpt-extraction.service';
import { SchemaValidatorService } from '../modules/extraction/validation/schema-validator.service';
import { S3Service } from '../storage/s3.service';
import { ExtractionJob, JobStatus } from '../modules/extraction/entities/extraction-job.entity';
import { ExtractedField } from '../modules/extraction/entities/extracted-field.entity';
import { Document, DocumentStatus } from '../modules/documents/entities/document.entity';
import { ExtractionSchema } from '../modules/schemas/entities/extraction-schema.entity';
import { QUEUE_NAMES, JOB_NAMES } from '../queues/queue.constants';

interface ProcessDocumentJob {
  documentId: string;
  schemaId?: string;
}

@Processor(QUEUE_NAMES.EXTRACTION_PIPELINE)
export class ExtractionWorker {
  private readonly logger = new Logger(ExtractionWorker.name);
  private readonly CONFIDENCE_THRESHOLD = 0.85;

  constructor(
    private ocr: OcrService,
    private gpt: GptExtractionService,
    private validator: SchemaValidatorService,
    private s3: S3Service,
    @InjectRepository(ExtractionJob)     private jobRepo: Repository<ExtractionJob>,
    @InjectRepository(ExtractedField)    private fieldRepo: Repository<ExtractedField>,
    @InjectRepository(Document)          private docRepo: Repository<Document>,
    @InjectRepository(ExtractionSchema)  private schemaRepo: Repository<ExtractionSchema>,
    @InjectQueue(QUEUE_NAMES.WEBHOOK_DELIVERY) private webhookQueue: Queue,
  ) {}

  @Process(JOB_NAMES.PROCESS_DOCUMENT)
  async handle(job: Job<ProcessDocumentJob>): Promise<void> {
    const { documentId, schemaId } = job.data;
    this.logger.log(`Processing document ${documentId}`);

    // Mark document as processing
    await this.docRepo.update(documentId, { status: DocumentStatus.PROCESSING });

    // Create extraction job record
    let extJob = this.jobRepo.create({ documentId, schemaId, status: JobStatus.PENDING, startedAt: new Date() });
    extJob = await this.jobRepo.save(extJob);

    try {
      const doc = await this.docRepo.findOne({ where: { id: documentId } });
      if (!doc) throw new Error(`Document ${documentId} not found`);

      // ── Step 1: Download from S3 ──────────────────────────────
      const fileBuffer = await this.s3.download(doc.s3Key);

      // ── Step 2: OCR ───────────────────────────────────────────
      await this.jobRepo.update(extJob.id, { status: JobStatus.OCR });
      const { text: ocrText, confidence: ocrConfidence } = doc.mimeType === 'application/pdf'
        ? await this.ocr.extractFromPdf(fileBuffer)
        : await this.ocr.extractText(fileBuffer, doc.mimeType);

      await this.jobRepo.update(extJob.id, { ocrText });

      // ── Step 3: GPT-4o Extraction ─────────────────────────────
      await this.jobRepo.update(extJob.id, { status: JobStatus.LLM });
      const schema = schemaId ? await this.schemaRepo.findOne({ where: { id: schemaId } }) : null;
      const schemaFields = schema?.fields || [
        { name: 'document_type', type: 'string' as const, required: false },
        { name: 'date',          type: 'date'   as const, required: false },
        { name: 'total_amount',  type: 'number' as const, required: false },
        { name: 'summary',       type: 'string' as const, required: false },
      ];

      const extraction = await this.gpt.extract(ocrText, schemaFields, schema?.documentType || 'document');

      // ── Step 4: Validate ──────────────────────────────────────
      await this.jobRepo.update(extJob.id, { status: JobStatus.VALIDATING });
      const validationResults = this.validator.validate(extraction.fields, schemaFields);
      const avgConfidence = this.validator.computeAvgConfidence(extraction.fields, validationResults);

      // ── Step 5: Save extracted fields ─────────────────────────
      const fieldEntities = Object.entries(extraction.fields).map(([name, data]) => {
        const validation = validationResults.find(v => v.fieldName === name);
        return this.fieldRepo.create({
          jobId: extJob.id,
          fieldName: name,
          value: data.value !== null && data.value !== undefined ? String(data.value) : null,
          confidence: data.confidence,
          isValid: validation?.isValid ?? false,
          validationError: validation?.error,
        });
      });
      await this.fieldRepo.save(fieldEntities);

      // ── Step 6: Update job + document status ──────────────────
      await this.jobRepo.update(extJob.id, {
        status: JobStatus.COMPLETED,
        tokensUsed: extraction.tokensUsed,
        completedAt: new Date(),
      });

      const needsReview = avgConfidence < this.CONFIDENCE_THRESHOLD;
      const finalStatus = needsReview ? DocumentStatus.NEEDS_REVIEW : DocumentStatus.COMPLETED;
      await this.docRepo.update(documentId, { status: finalStatus, avgConfidence });

      this.logger.log(`Document ${documentId} processed: confidence=${avgConfidence.toFixed(2)} status=${finalStatus}`);

      // ── Step 7: Queue webhook delivery ────────────────────────
      await this.webhookQueue.add(JOB_NAMES.DELIVER_WEBHOOK, { documentId }, { attempts: 3, backoff: { type: 'exponential', delay: 5000 } });

    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Extraction failed for document ${documentId}: ${msg}`);
      await this.jobRepo.update(extJob.id, { status: JobStatus.FAILED, errorMessage: msg, completedAt: new Date() });
      await this.docRepo.update(documentId, { status: DocumentStatus.FAILED, errorMessage: msg });
      throw error;
    }
  }
}