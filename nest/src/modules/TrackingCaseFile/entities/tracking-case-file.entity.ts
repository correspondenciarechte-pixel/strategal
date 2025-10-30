import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { User } from '../../users/users.entity';
import { CaseFile } from '../../case-file/case-file.entity';
import { TrackingHeader } from './tracking-header.entity';
import { Document } from '../../document/document.entity';

@Entity('TrackingCaseFile')
export class TrackingCaseFile {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @Column({ name: 'trackingDate', type: 'timestamp' })
  trackingDate: Date;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'updateByUserId' })
  updateByUser: User;

  @ManyToOne(() => CaseFile, caseFile => caseFile.trackingCaseFiles, { eager: false })
  @Index()
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => TrackingHeader, { eager: false })
  @Index()
  @JoinColumn({ name: 'trackingHeaderId' })
  trackingHeader: TrackingHeader;

  @ManyToOne(() => Document, { eager: false, nullable: true })
  @JoinColumn({ name: 'documentId' })
  document: Document;
}