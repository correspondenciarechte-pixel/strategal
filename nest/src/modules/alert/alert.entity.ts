import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from '../users/users.entity';
import { CaseFile } from '../case-file/case-file.entity';

@Entity('Alerts')
export class Alert {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  userId: number;

  @Column({ nullable: true })
  caseFileId: number;

  @Column({ nullable: true })
  taskId: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.alerts)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'text', nullable: true })
  reason: string;

  @Column({ type: 'date', nullable: true })
  generationDate: Date;

  @Column({ type: 'date', nullable: true })
  dueDate: Date;

  @Column({ type: 'varchar', nullable: true })
  channel: string;

  @Column({ type: 'boolean', default: false })
  isHandled: boolean;

  @ManyToOne(() => User, user => user.alerts)
  @JoinColumn({ name: 'handledBy' })
  handledBy: User;

  @CreateDateColumn()
  handledAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}