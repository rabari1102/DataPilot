import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Document, DocumentStatus } from './entities/document.entity';
import { ExtractedField } from '../extraction/entities/extracted-field.entity';
import { ExtractionJob } from '../extraction/entities/extraction-job.entity';
import { S3Service } from '../../storage/s3.service';
import { QUEUE_NAMES, JOB_NAMES } from '../../queues/queue.constants';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    @InjectRepository(Document)       private docRepo: Repository<Document>,
    @InjectRepository(ExtractedField) private fieldRepo: Repository<ExtractedField>,
    @InjectRepository(ExtractionJob)  private jobRepo: Repository<ExtractionJob>,
    private s3: S3Service,
    @InjectQueue(QUEUE_NAMES.EXTRACTION_PIPELINE) private extractQueue: Queue,
  ) {}

  async uploadAndQueue(buffer: Buffer, filename: string, mimeType: string, size: number, projectId: string, schemaId?: string) {
    const s3Key = await this.s3.upload(buffer, filename, mimeType);
    const doc = await this.docRepo.save(this.docRepo.create({ filename, s3Key, mimeType, fileSizeBytes: size, projectId, schemaId, status: DocumentStatus.PENDING }));
    await this.extractQueue.add(JOB_NAMES.PROCESS_DOCUMENT, { documentId: doc.id, schemaId }, { attempts: 3, backoff: { type: 'exponential', delay: 3000 } });
    this.logger.log(`Document ${doc.id} queued for extraction`);
    return { documentId: doc.id, status: doc.status, message: 'Document queued for AI extraction' };
  }

  async list(): Promise<Document[]> {
    return this.docRepo.find({ order: { createdAt: 'DESC' }, take: 100 });
  }

  async getById(id: string): Promise<Document & { job?: ExtractionJob }> {
    const doc = await this.docRepo.findOne({ where: { id } });
    if (!doc) throw new NotFoundException(`Document ${id} not found`);
    const job = await this.jobRepo.findOne({ where: { documentId: id }, order: { createdAt: 'DESC' } });
    return { ...doc, job: job || undefined };
  }

  async getFields(documentId: string): Promise<ExtractedField[]> {
    const job = await this.jobRepo.findOne({ where: { documentId }, order: { createdAt: 'DESC' } });
    if (!job) throw new NotFoundException('No extraction job found for this document');
    return this.fieldRepo.find({ where: { jobId: job.id }, order: { fieldName: 'ASC' } });
  }
}