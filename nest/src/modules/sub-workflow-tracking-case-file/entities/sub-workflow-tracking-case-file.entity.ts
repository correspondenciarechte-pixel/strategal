import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { SubWorkflowHeader } from '../../sub-workflow-tables/entities/sub-workflow-header.entity';
import { User } from '../../users/users.entity';
import { SubWorkflowStatus } from './sub-workflow-status.entity';

@Entity('SubWorkflowTrackingCaseFiles')
export class SubWorkflowTrackingCaseFile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'trackingDate', type: 'timestamp' })
  trackingDate: Date;

  @Column({ name: 'comments', type: 'varchar', length: 255, nullable: true })
  comments?: string;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @ManyToOne(() => SubWorkflowHeader, header => header.trackingCaseFiles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'trackingHeaderId' })
  trackingHeader: SubWorkflowHeader;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'updateByUserId' })
  updateByUser: User;

  @OneToMany(() => SubWorkflowStatus, status => status.caseFile)
  subWorkflowStatuses: SubWorkflowStatus[];
}

