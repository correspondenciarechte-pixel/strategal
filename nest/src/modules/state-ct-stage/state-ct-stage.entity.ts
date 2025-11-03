import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { StateCtFamilyLawsuit } from '../state-ct-family-lawsuit/state-ct-family-lawsuit.entity';
import { User } from '../users/users.entity';

@Entity('StateCtStages')
export class StateCtStage {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => StateCtFamilyLawsuit, StateCt => StateCt.stages)
  @JoinColumn({ name: 'StateCtId' })
  StateCt: StateCtFamilyLawsuit;

  @Column({ type: 'varchar', nullable: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'date', nullable: true })
  startDate: Date;

  @Column({ type: 'date', nullable: true })
  endDate: Date;

  @Column({ type: 'varchar', nullable: true })
  status: string;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdBy' })
  createdBy: User;

  @CreateDateColumn()
  createdAt: Date;
}