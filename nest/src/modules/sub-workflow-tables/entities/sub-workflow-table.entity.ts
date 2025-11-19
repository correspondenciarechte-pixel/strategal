import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { SubWorkflowHeader } from '../../sub-workflow-tables/entities/sub-workflow-header.entity';
import { SubWorkflowTrackingCaseFile } from '../../sub-workflow-tracking-case-file/entities/sub-workflow-tracking-case-file.entity';
import { Authority } from '../../authority/authority.entity';
import { Subject } from '../../subject/subject.entity';

@Entity('SubWorkflowTables')
export class SubWorkflowTable {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'name', type: 'varchar', length: 150 })
  tableName: string;

  @Column({ name: 'description', type: 'varchar', length: 255, nullable: true })
  description?: string;

  @Column({ name: 'isActive', type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => Authority, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'authorityId' })
  authority: Authority;

  @ManyToOne(() => Subject, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'subjectId' })
  subject: Subject;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @OneToMany(() => SubWorkflowHeader, header => header.trackingTable)
  headers: SubWorkflowHeader[];

  @OneToMany(() => SubWorkflowTrackingCaseFile, tracking => tracking.trackingTable)
  trackingCaseFiles: SubWorkflowTrackingCaseFile[];
}

