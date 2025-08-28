import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';

@Entity('PntRequests')
export class PntRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TjajalCompliance, compliance => compliance.pntRequests)
  @JoinColumn({ name: 'complianceId' })
  compliance: TjajalCompliance;

  @Column({ type: 'varchar', nullable: true })
  type: string;

  @Column({ type: 'varchar', nullable: true })
  folio: string;

  @Column({ type: 'varchar', nullable: true })
  status: string;

  @Column({ type: 'date', nullable: true })
  deadline: Date;

  @Column({ type: 'varchar', nullable: true })
  account: string;

  @Column({ type: 'varchar', nullable: true })
  applicant: string;

  @Column({ type: 'varchar', nullable: true })
  linkedCaseFile: string;

  @Column({ type: 'varchar', nullable: true })
  obligatedSubject: string;

  @Column({ type: 'text', nullable: true })
  response: string;

  @Column({ type: 'varchar', nullable: true })
  complaintAdmission: string;

  @Column({ type: 'varchar', nullable: true })
  reply: string;

  @Column({ type: 'date', nullable: true })
  responseDate: Date;

  @Column({ type: 'text', nullable: true })
  observations: string;
}