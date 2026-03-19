import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors();
  const swagger = new DocumentBuilder()
    .setTitle('DataPilot API')
    .setDescription('AI Document Processing Pipeline — REST API Reference')
    .setVersion('1.0.0')
    .addTag('Documents', 'Upload and manage documents')
    .addTag('Schemas', 'Extraction schema management')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swagger));
  const port = config.get<number>('port') || 3000;
  await app.listen(port);
  const logger = new Logger('Bootstrap');
  logger.log(`🗂️  DataPilot API → http://localhost:${port}/api`);
  logger.log(`📚 Swagger docs  → http://localhost:${port}/api/docs`);
}
bootstrap();