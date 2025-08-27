import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';

@Entity('AmparoCompliances')
export class AmparoCompliance {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TjajalCompliance, compliance => compliance.amparoCompliances)
  @JoinColumn({ name: 'complianceId' })
  compliance: TjajalCompliance;

  @Column({ type: 'date', nullable: true })
  registrationDate: Date;

  @Column({ type: 'boolean', default: false })
  isCaseFileLinked: boolean;

  @Column({ type: 'text', nullable: true })
  authorities: string;

  @Column({ type: 'boolean', default: false })
  isSetjLink: boolean;

  @Column({ type: 'text', nullable: true })
  observations: string;
}
