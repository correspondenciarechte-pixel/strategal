import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CorporateControl } from '../corporate-control/corporate-control.entity';

@Entity('CorporateFollowUps')
export class CorporateFollowUp {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CorporateControl, control => control.followUp)
  @JoinColumn({ name: 'controlId' })
  control: CorporateControl;

  @Column({ type: 'varchar', nullable: true })
  act: string;

  @Column({ type: 'text', nullable: true })
  requirements: string;

  @Column({ type: 'boolean', default: false })
  isSentToNotary: boolean;

  @Column({ type: 'boolean', default: false })
  isFinalDraft: boolean;

  @Column({ type: 'date', nullable: true })
  signature: Date;

  @Column({ type: 'boolean', default: false })
  isChangesApplied: boolean;

  @Column({ type: 'boolean', default: false })
  isCertifiedCopy: boolean;

  @Column({ type: 'boolean', default: false })
  isAcknowledgment: boolean;

  @Column({ type: 'boolean', default: false })
  isTestimony: boolean;

  @Column({ type: 'boolean', default: false })
  isReviewSlip: boolean;

  @Column({ type: 'varchar', nullable: true })
  cps: string;

  @Column({ type: 'varchar', nullable: true })
  invoice: string;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @Column({ type: 'date', nullable: true })
  nextFollowUp: Date;
}