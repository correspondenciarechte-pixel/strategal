import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { SubWorkflowTable } from './sub-workflow-table.entity';
import { SubWorkflowTrackingCaseFile } from '../../sub-workflow-tracking-case-file/entities/sub-workflow-tracking-case-file.entity';
import { Authority } from '../../authority/authority.entity';
import { Subject } from '../../subject/subject.entity';

@Entity('SubWorkflowHeaders')
export class SubWorkflowHeader {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => SubWorkflowTable, table => table.headers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'trackingTableId' })
  trackingTable: SubWorkflowTable;

  @Column({ name: 'authorityId', type: 'int', nullable: true })
  authorityId: number | null;

  @ManyToOne(() => Authority, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'authorityId' })
  authority: Authority;

  @ManyToOne(() => Subject, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'subjectId' })
  subject: Subject;

  @Column({ name: 'headerName', type: 'varchar', length: 255 })
  headerName: string;

  @Column({ name: 'displayOrder', type: 'int', default: 0 })
  displayOrder: number;

  @Column({ name: 'color', type: 'varchar', length: 50, nullable: true, default: null })
  color: string | null;

  @Column({ name: 'lagDays', type: 'int', nullable: true, default: null, comment: 'Días hábiles de rezago permitidos para este header' })
  lagDays: number | null;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @OneToMany(() => SubWorkflowTrackingCaseFile, trackingCaseFile => trackingCaseFile.trackingHeader)
  trackingCaseFiles: SubWorkflowTrackingCaseFile[];
}

