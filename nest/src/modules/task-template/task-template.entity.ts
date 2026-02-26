import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('TaskTemplates')
export class TaskTemplate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255 })
  authority: string;

  @Column({ type: 'varchar', length: 255 })
  subject: string;

  @Column({ type: 'text' })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'text', nullable: true })
  taskData: string | null;

  @Column({ type: 'json', nullable: true })
  documentLinks: Array<{ url: string; fileName: string; label: string }>;

  @Column({ type: 'json', nullable: true })
  policyDocumentLink: { url: string; fileName: string; label: string } | null;
}
