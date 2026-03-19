export const QUEUE_NAMES = {
  EXTRACTION_PIPELINE: 'extraction-pipeline',
  WEBHOOK_DELIVERY:    'webhook-delivery',
} as const;

export const JOB_NAMES = {
  PROCESS_DOCUMENT: 'process-document',
  DELIVER_WEBHOOK:  'deliver-webhook',
  RETRY_FAILED:     'retry-failed',
} as const;
