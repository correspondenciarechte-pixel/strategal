import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { StateCtCivilCommercial } from '../state-ct-civil-commercial/state-ct-civil-commercial.entity';
import { User } from '../users/users.entity';

@Entity('StateCtCivilCommercialStages')
export class StateCtCivilCommercialStage {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => StateCtCivilCommercial, stateCt => stateCt.stages)
  @JoinColumn({ name: 'stateCtId' })
  stateCt: StateCtCivilCommercial;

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