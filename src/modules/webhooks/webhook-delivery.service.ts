import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import * as crypto from 'crypto';
import { WebhookDelivery, DeliveryStatus } from './entities/webhook-delivery.entity';
import { Document } from '../documents/entities/document.entity';
import { ExtractedField } from '../extraction/entities/extracted-field.entity';
import { ExtractionJob } from '../extraction/entities/extraction-job.entity';

@Injectable()
export class WebhookDeliveryService {
  private readonly logger = new Logger(WebhookDeliveryService.name);

  constructor(
    @InjectRepository(WebhookDelivery) private deliveryRepo: Repository<WebhookDelivery>,
    @InjectRepository(Document)        private docRepo: Repository<Document>,
    @InjectRepository(ExtractedField)  private fieldRepo: Repository<ExtractedField>,
    @InjectRepository(ExtractionJob)   private jobRepo: Repository<ExtractionJob>,
  ) {}

  async deliver(documentId: string): Promise<void> {
    const doc = await this.docRepo.findOne({ where: { id: documentId }, relations: ['project'] });
    if (!doc?.project?.webhookUrl) { this.logger.log(`No webhook configured for project ${doc?.projectId}`); return; }

    const job = await this.jobRepo.findOne({ where: { documentId }, order: { createdAt: 'DESC' } });
    const fields = job ? await this.fieldRepo.find({ where: { jobId: job.id } }) : [];

    const payload = {
      event: 'document.processed',
      documentId: doc.id,
      filename: doc.filename,
      status: doc.status,
      avgConfidence: doc.avgConfidence,
      processedAt: new Date().toISOString(),
      fields: fields.map(f => ({ name: f.fieldName, value: f.value, confidence: f.confidence, isValid: f.isValid })),
    };

    const delivery = await this.deliveryRepo.save(
      this.deliveryRepo.create({ documentId, url: doc.project.webhookUrl, status: DeliveryStatus.PENDING })
    );

    try {
      const body = JSON.stringify(payload);
      const signature = doc.project.webhookSecret
        ? crypto.createHmac('sha256', doc.project.webhookSecret).update(body).digest('hex')
        : '';

      const res = await axios.post(doc.project.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          'X-DataPilot-Signature': signature,
          'X-DataPilot-Document-ID': documentId,
        },
        timeout: 15000,
      });

      await this.deliveryRepo.update(delivery.id, {
        status: DeliveryStatus.DELIVERED,
        httpStatus: res.status,
        attempts: 1,
        deliveredAt: new Date(),
      });
      this.logger.log(`Webhook delivered for document ${documentId} → ${res.status}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delivery failed';
      await this.deliveryRepo.update(delivery.id, {
        status: DeliveryStatus.FAILED, attempts: 1, lastError: msg,
      });
      this.logger.error(`Webhook delivery failed for ${documentId}: ${msg}`);
      throw err;
    }
  }
}