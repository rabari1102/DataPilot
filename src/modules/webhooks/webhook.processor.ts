import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { WebhookDeliveryService } from './webhook-delivery.service';
import { QUEUE_NAMES, JOB_NAMES } from '../../queues/queue.constants';

@Processor(QUEUE_NAMES.WEBHOOK_DELIVERY)
export class WebhookProcessor {
  private readonly logger = new Logger(WebhookProcessor.name);
  constructor(private readonly deliveryService: WebhookDeliveryService) {}

  @Process(JOB_NAMES.DELIVER_WEBHOOK)
  async handle(job: Job<{ documentId: string }>): Promise<void> {
    this.logger.log(`Delivering webhook for document ${job.data.documentId}`);
    await this.deliveryService.deliver(job.data.documentId);
  }
}