import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { CaseFile } from '../../case-file/case-file.entity';
import { SubWorkflowTable } from '../../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../../sub-workflow-tables/entities/sub-workflow-header.entity';

@Entity('SubWorkflowStatus')
@Index(['caseFile'], { unique: false })
export class SubWorkflowStatus {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.subWorkflowStatuses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => SubWorkflowTable, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'trackingTableId' })
  trackingTable: SubWorkflowTable;

  @ManyToOne(() => SubWorkflowHeader, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'trackingHeaderId' })
  trackingHeader: SubWorkflowHeader;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @Column({ name: 'headerName', type: 'varchar', length: 255 })
  headerName: string;
}

