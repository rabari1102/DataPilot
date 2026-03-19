import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';
import { v4 as uuid } from 'uuid';

@Injectable()
export class S3Service implements OnModuleInit {
  private client: S3Client;
  private bucket: string;
  private readonly logger = new Logger(S3Service.name);

  constructor(private config: ConfigService) {}

  onModuleInit(): void {
    this.bucket = this.config.get<string>('s3.bucket')!;
    this.client = new S3Client({
      endpoint: this.config.get<string>('s3.endpoint'),
      region:   this.config.get<string>('s3.region'),
      credentials: {
        accessKeyId:     this.config.get<string>('s3.accessKey')!,
        secretAccessKey: this.config.get<string>('s3.secretKey')!,
      },
      forcePathStyle: true, // Required for MinIO
    });
    this.logger.log('✅ S3/MinIO client initialized');
  }

  async upload(buffer: Buffer, filename: string, mimeType: string): Promise<string> {
    const key = `documents/${uuid()}-${filename}`;
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      Metadata: { originalName: filename },
    }));
    this.logger.log(`Uploaded: ${key}`);
    return key;
  }

  async download(s3Key: string): Promise<Buffer> {
    const res = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: s3Key }));
    const stream = res.Body as Readable;
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on('data', (c: Buffer) => chunks.push(c));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
  }

  async delete(s3Key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: s3Key }));
  }
}