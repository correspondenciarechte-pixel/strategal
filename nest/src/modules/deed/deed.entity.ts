import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CorporateControl } from '../corporate-control/corporate-control.entity';

@Entity('Deeds')
export class Deed {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CorporateControl, control => control.deeds)
  @JoinColumn({ name: 'controlId' })
  control: CorporateControl;

  @Column({ type: 'boolean', default: false })
  isNotarySentProject: boolean;

  @Column({ type: 'boolean', default: false })
  isProjectReviewed: boolean;

  @Column({ type: 'boolean', default: false })
  isChangesAccepted: boolean;

  @Column({ type: 'boolean', default: false })
  isFinalProjectDelivered: boolean;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @Column({ type: 'date', nullable: true })
  clientSubmissionDate: Date;

  @Column({ type: 'date', nullable: true })
  clientAcceptanceDate: Date;
}