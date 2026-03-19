import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';
export interface SchemaField { name: string; type: 'string'|'number'|'date'|'boolean'|'array'; required: boolean; description?: string; }
@Entity('extraction_schemas')
export class ExtractionSchema {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'project_id', nullable: true }) projectId: string;
  @Column({ length: 100 }) name: string;
  @Column({ length: 50, name: 'document_type' }) documentType: string;
  @Column({ type: 'jsonb' }) fields: SchemaField[];
  @Column({ default: true, name: 'is_active' }) isActive: boolean;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}