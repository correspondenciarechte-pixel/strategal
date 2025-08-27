import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Task } from '../task/task.entity';
import { User } from '../users/users.entity';

@Entity('Treasury')
export class Treasury {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Task)
  @JoinColumn({ name: 'caseFileId' })
  task: Task;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'requestingLawyerId' })
  requestingLawyer: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'assignedTo' })
  assignedTo: User;

  @Column({ type: 'boolean', default: false })
  isPaymentWithInvoice: boolean;

  @Column({ type: 'boolean', default: false })
  isSentToTreasury: boolean;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @Column({ type: 'datetime', nullable: true })
  closedDate: Date;
}