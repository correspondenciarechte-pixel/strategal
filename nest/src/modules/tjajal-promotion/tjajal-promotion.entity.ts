import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';

@Entity('TjajalPromotions')
export class TjajalPromotion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TjajalCompliance, compliance => compliance.tjajalPromotions)
  @JoinColumn({ name: 'complianceId' })
  compliance: TjajalCompliance;

  @Column({ type: 'varchar', nullable: true })
  pendingActs: string;

  @Column({ type: 'date', nullable: true })
  judgmentDate: Date;

  @Column({ type: 'date', nullable: true })
  causeDate: Date;

  @Column({ type: 'text', nullable: true })
  observations: string;
}