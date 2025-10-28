import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn,} from 'typeorm';
import { User } from '../../users/users.entity';
import { CaseFile } from '../../case-file/case-file.entity';
import { TrackingHeader } from './tracking-header.entity';
import { Document } from '../../document/document.entity';

@Entity('Tracking_case_files')
export class TrackingCaseFile {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @Column({ name: 'trackingDate', type: 'timestamp' })
  trackingDate: Date;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @Column({ name: 'updateByUserId' })
  updateByUserId: number;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'updateByUserId' })
  updateByUser: User;

  @Column({ name: 'caseFileId' })
  caseFileId: number;

  @ManyToOne(() => CaseFile, { eager: false })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ name: 'trackingHeaderId' })
  trackingHeaderId: number;

  @ManyToOne(() => TrackingHeader, { eager: false })
  @JoinColumn({ name: 'trackingHeaderId' })
  trackingHeader: TrackingHeader;

  @Column({ name: 'documentId', nullable: true })
  documentId: number;

  @ManyToOne(() => Document, { eager: false, nullable: true })
  @JoinColumn({ name: 'documentId' })
  document: Document;
}