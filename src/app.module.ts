import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { MulterModule } from '@nestjs/platform-express';
import configuration from './config/configuration';
import { Project }          from './modules/projects/entities/project.entity';
import { Document }         from './modules/documents/entities/document.entity';
import { ExtractionJob }    from './modules/extraction/entities/extraction-job.entity';
import { ExtractedField }   from './modules/extraction/entities/extracted-field.entity';
import { ExtractionSchema } from './modules/schemas/entities/extraction-schema.entity';
import { WebhookDelivery }  from './modules/webhooks/entities/webhook-delivery.entity';
import { DocumentsController }     from './modules/documents/documents.controller';
import { DocumentsService }        from './modules/documents/documents.service';
import { OcrService }              from './modules/extraction/ocr/ocr.service';
import { GptExtractionService }    from './modules/extraction/llm/gpt-extraction.service';
import { SchemaValidatorService }  from './modules/extraction/validation/schema-validator.service';
import { WebhookDeliveryService }  from './modules/webhooks/webhook-delivery.service';
import { WebhookProcessor }        from './modules/webhooks/webhook.processor';
import { ExtractionWorker }        from './workers/extraction.worker';
import { S3Service }               from './storage/s3.service';
import { JwtAuthGuard }            from './modules/auth/guards/jwt-auth.guard';
import { QUEUE_NAMES }             from './queues/queue.constants';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        type: 'postgres',
        host:     c.get('database.host'),
        port:     c.get('database.port'),
        username: c.get('database.username'),
        password: c.get('database.password'),
        database: c.get('database.name'),
        entities: [Project, Document, ExtractionJob, ExtractedField, ExtractionSchema, WebhookDelivery],
        synchronize: c.get('nodeEnv') === 'development',
      }),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({ redis: { host: c.get('redis.host'), port: c.get('redis.port') } }),
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.EXTRACTION_PIPELINE },
      { name: QUEUE_NAMES.WEBHOOK_DELIVERY },
    ),
    MulterModule.register({ dest: '/tmp/uploads' }),
    TypeOrmModule.forFeature([Project, Document, ExtractionJob, ExtractedField, ExtractionSchema, WebhookDelivery]),
  ],
  controllers: [DocumentsController],
  providers: [
    DocumentsService, OcrService, GptExtractionService, SchemaValidatorService,
    WebhookDeliveryService, WebhookProcessor, ExtractionWorker, S3Service, JwtAuthGuard,
  ],
})
export class AppModule {}