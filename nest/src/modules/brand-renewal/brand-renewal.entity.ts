import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';

@Entity('BrandRenewals')
export class BrandRenewal {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ImpiCaseFile, expImpi => expImpi.brandRenewals)
  @JoinColumn({ name: 'impiCaseFileId' })
  impiCaseFile: ImpiCaseFile;

  @Column({ type: 'boolean', default: false })
  isNearExpiration: boolean;

  @Column({ type: 'boolean', default: false })
  isRenewalProposalSent: boolean;

  @Column({ type: 'boolean', default: false })
  isClientAccepted: boolean;

  @Column({ type: 'boolean', default: false })
  isProcedureDone: boolean;

  @Column({ type: 'boolean', default: false })
  isDenied: boolean;

  @Column({ type: 'date', nullable: true })
  renewalDate: Date;

  @CreateDateColumn()
  createdAt: Date;
}