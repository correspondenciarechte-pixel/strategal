import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { JudicialCt } from '../judicial-ct/judicial-ct.entity';
import { User } from '../users/users.entity';
import { LawsuitType } from '../../enums/lawsuit-type.enum';

@Entity('JudicialCtStages')
export class JudicialCtStage {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => JudicialCt, JudicialCt => JudicialCt.stages)
  @JoinColumn({ name: 'JudicialCtId' })
  JudicialCt: JudicialCt;

  @Column({ type: 'enum', enum: [LawsuitType.INDIRECT_AMPARE, LawsuitType.DIRECT_AMPARE] })
  lawsuitType: LawsuitType;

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