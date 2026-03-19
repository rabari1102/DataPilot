import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Project } from '../../projects/entities/project.entity';
export enum DocumentStatus { PENDING='pending', PROCESSING='processing', COMPLETED='completed', NEEDS_REVIEW='needs_review', FAILED='failed' }
@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ length: 255 }) filename: string;
  @Column({ length: 500, name: 's3_key' }) s3Key: string;
  @Column({ length: 100, name: 'mime_type' }) mimeType: string;
  @Column({ default: 0, name: 'file_size_bytes' }) fileSizeBytes: number;
  @Column({ type: 'enum', enum: DocumentStatus, default: DocumentStatus.PENDING }) status: DocumentStatus;
  @Column({ nullable: true, name: 'schema_id' }) schemaId: string;
  @Column({ nullable: true, type: 'float', name: 'avg_confidence' }) avgConfidence: number;
  @Column({ nullable: true, type: 'text', name: 'error_message' }) errorMessage: string;
  @ManyToOne(() => Project) @JoinColumn({ name: 'project_id' }) project: Project;
  @Column({ name: 'project_id' }) projectId: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}