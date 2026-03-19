import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
export enum DeliveryStatus { PENDING='pending', DELIVERED='delivered', FAILED='failed' }
@Entity('webhook_deliveries')
export class WebhookDelivery {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'document_id' }) documentId: string;
  @Column({ length: 500 }) url: string;
  @Column({ type: 'enum', enum: DeliveryStatus, default: DeliveryStatus.PENDING }) status: DeliveryStatus;
  @Column({ nullable: true, name: 'http_status' }) httpStatus: number;
  @Column({ default: 0 }) attempts: number;
  @Column({ nullable: true, type: 'text', name: 'last_error' }) lastError: string;
  @Column({ nullable: true, type: 'timestamptz', name: 'delivered_at' }) deliveredAt: Date;
  @CreateDateColumn() createdAt: Date;
}