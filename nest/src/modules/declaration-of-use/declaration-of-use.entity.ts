import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';

@Entity('DeclarationOfUses')
export class DeclarationOfUse {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ImpiCaseFile, expImpi => expImpi.declarationOfUses)
  @JoinColumn({ name: 'impiCaseFileId' })
  impiCaseFile: ImpiCaseFile;

  @Column({ type: 'boolean', default: false })
  isThirdYearFulfilled: boolean;

  @Column({ type: 'boolean', default: false })
  isProposalSent: boolean;

  @Column({ type: 'boolean', default: false })
  isClientAcceptance: boolean;

  @Column({ type: 'boolean', default: false })
  isProcedureCompleted: boolean;

  @Column({ type: 'boolean', default: false })
  isRefusal: boolean;

  @Column({ type: 'date', nullable: true })
  useDate: Date;

  @CreateDateColumn()
  createdAt: Date;
}