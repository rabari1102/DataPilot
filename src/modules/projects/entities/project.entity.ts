import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';
@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ length: 100 }) name: string;
  @Column({ nullable: true, length: 500, name: 'webhook_url' }) webhookUrl: string;
  @Column({ nullable: true, length: 64, name: 'webhook_secret' }) webhookSecret: string;
  @Column({ length: 64, name: 'api_key_hash' }) apiKeyHash: string;
  @Column({ default: true, name: 'is_active' }) isActive: boolean;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
}
