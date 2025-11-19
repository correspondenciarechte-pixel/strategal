import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { SubWorkflowHeader } from '../../sub-workflow-tables/entities/sub-workflow-header.entity';
import { SubWorkflowTable } from '../../sub-workflow-tables/entities/sub-workflow-table.entity';
import { CaseFile } from '../../case-file/case-file.entity';
import { User } from '../../users/users.entity';
import { Document } from '../../document/document.entity';

@Entity('SubWorkflowTrackingCaseFiles')
@Index(['caseFile', 'trackingTable', 'trackingHeader'], { unique: true })
export class SubWorkflowTrackingCaseFile {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => SubWorkflowTable, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'trackingTableId' })
  trackingTable: SubWorkflowTable;

  @ManyToOne(() => SubWorkflowHeader, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'trackingHeaderId' })
  trackingHeader: SubWorkflowHeader;

  @Column({ name: 'headerName', type: 'varchar', length: 255 })
  headerName: string;

  @Column({ name: 'trackingDate', type: 'timestamp', nullable: true })
  trackingDate?: Date;

  @Column({ name: 'comments', type: 'varchar', length: 255, nullable: true })
  comments?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdByUserId' })
  createdByUser?: User;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'updatedByUserId' })
  updatedByUser?: User;

  @ManyToOne(() => Document, { eager: false, nullable: true })
  @JoinColumn({ name: 'documentId' })
  document?: Document;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}

