import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, ManyToOne } from 'typeorm';
import { Proposal } from '../proposal/proposal.entity';
import { Task } from '../task/task.entity';

@Entity('Requirements')
export class Requirement {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => Proposal, proposal => proposal.requirement)
  @JoinColumn({ name: 'proposalId' })
  proposal: Proposal;

  @Column({ type: 'boolean', default: false })
  hasLegalInterest: boolean;

  @Column({ type: 'boolean', default: false })
  hasActExistence: boolean;

  @Column({ type: 'boolean', default: false })
  hasNotificationRecord: boolean;

  @Column({ type: 'boolean', default: false })
  hasTransparencyRequest: boolean;

  @Column({ type: 'boolean', default: false })
  hasPaymentReceipt: boolean;

  @Column({ type: 'text', nullable: true })
  otherEvidence: string;

  @Column({ type: 'boolean', default: false })
  isReceivedComplete: boolean;

  @Column({ type: 'boolean', default: false })
  hasUploadedFiles: boolean;

  @Column({ type: 'date', nullable: true })
  receptionDate: Date;

  @ManyToOne(() => Task, task => task.requirements)
  @JoinColumn({ name: 'taskId' })
  task: Task;
}