import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ExtractionJob } from './extraction-job.entity';
@Entity('extracted_fields')
export class ExtractedField {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => ExtractionJob) @JoinColumn({ name: 'job_id' }) job: ExtractionJob;
  @Column({ name: 'job_id' }) jobId: string;
  @Column({ length: 100, name: 'field_name' }) fieldName: string;
  @Column({ type: 'text', nullable: true }) value: string;
  @Column({ type: 'float', default: 0.0 }) confidence: number;
  @Column({ type: 'text', nullable: true, name: 'source_text' }) sourceText: string;
  @Column({ default: false, name: 'is_valid' }) isValid: boolean;
  @Column({ nullable: true, name: 'validation_error' }) validationError: string;
  @CreateDateColumn() createdAt: Date;
}