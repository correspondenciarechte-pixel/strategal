import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';

@Entity('Setj')
export class Setj {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TjajalCompliance, compliance => compliance.setj)
  @JoinColumn({ name: 'complianceId' })
  compliance: TjajalCompliance;

  @Column({ type: 'boolean', default: false })
  isLinked: boolean;

  @Column({ type: 'date', nullable: true })
  linkingDate: Date;

  @Column({ type: 'text', nullable: true })
  authorities: string;

  @Column({ type: 'text', nullable: true })
  observations: string;
}