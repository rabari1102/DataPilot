import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Document } from '../../documents/entities/document.entity';
export enum JobStatus { PENDING='pending', OCR='ocr', LLM='llm', VALIDATING='validating', COMPLETED='completed', FAILED='failed' }
@Entity('extraction_jobs')
export class ExtractionJob {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => Document) @JoinColumn({ name: 'document_id' }) document: Document;
  @Column({ name: 'document_id' }) documentId: string;
  @Column({ nullable: true, name: 'schema_id' }) schemaId: string;
  @Column({ type: 'enum', enum: JobStatus, default: JobStatus.PENDING }) status: JobStatus;
  @Column({ nullable: true, type: 'text', name: 'ocr_text' }) ocrText: string;
  @Column({ nullable: true, type: 'integer', name: 'tokens_used' }) tokensUsed: number;
  @Column({ nullable: true, type: 'text', name: 'error_message' }) errorMessage: string;
  @Column({ nullable: true, type: 'timestamptz', name: 'started_at' }) startedAt: Date;
  @Column({ nullable: true, type: 'timestamptz', name: 'completed_at' }) completedAt: Date;
  @CreateDateColumn() createdAt: Date;
}