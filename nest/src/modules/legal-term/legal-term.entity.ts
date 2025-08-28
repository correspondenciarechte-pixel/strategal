import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';

@Entity('LegalTerms')
@Index(['caseFile', 'deadline'])
export class LegalTerm {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.legalTerms)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'varchar', nullable: true })
  origin: string;

  @Column({ type: 'date', nullable: true })
  startDate: Date;

  @Column({ type: 'date', nullable: true })
  deadline: Date;

  @Column({ type: 'boolean', default: false })
  isFulfilled: boolean;

  @Column({ type: 'date', nullable: true })
  fulfilledAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;
}