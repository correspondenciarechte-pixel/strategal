import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CorporateControl } from '../corporate-control/corporate-control.entity';

@Entity('CorporatePayments')
export class CorporatePayment {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CorporateControl, control => control.payments)
  @JoinColumn({ name: 'controlId' })
  control: CorporateControl;

  @Column({ type: 'varchar', nullable: true })
  paymentType: string;

  @Column({ type: 'date', nullable: true })
  paymentDate: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  amount: number;

  @Column({ type: 'varchar', nullable: true })
  destination: string;
}