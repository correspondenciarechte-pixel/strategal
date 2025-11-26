import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, Index } from 'typeorm';
import { CaseFile } from '../../case-file/case-file.entity';
import { SubWorkflowTable } from '../../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../../sub-workflow-tables/entities/sub-workflow-header.entity';
import { User } from '../../users/users.entity';

@Entity('SubWorkflowTableChanges')
@Index(['caseFile', 'createdAt'])
@Index(['fromTrackingTable', 'createdAt'])
@Index(['toTrackingTable', 'createdAt'])
@Index(['caseFile', 'isActive'])
export class SubWorkflowTableChange {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => SubWorkflowTable, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'fromTrackingTableId' })
  fromTrackingTable?: SubWorkflowTable;

  @ManyToOne(() => SubWorkflowTable, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'toTrackingTableId' })
  toTrackingTable: SubWorkflowTable;

  @ManyToOne(() => SubWorkflowHeader, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'fromTrackingHeaderId' })
  fromTrackingHeader?: SubWorkflowHeader;

  @ManyToOne(() => SubWorkflowHeader, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'toTrackingHeaderId' })
  toTrackingHeader?: SubWorkflowHeader;

  @Column({ name: 'fromTableName', type: 'varchar', length: 150, nullable: true })
  fromTableName?: string;

  @Column({ name: 'toTableName', type: 'varchar', length: 150 })
  toTableName: string;

  @Column({ name: 'fromHeaderName', type: 'varchar', length: 255, nullable: true })
  fromHeaderName?: string;

  @Column({ name: 'isActive', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'comments', type: 'varchar', length: 500, nullable: true })
  comments?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'changedByUserId' })
  changedByUser?: User;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;
}

