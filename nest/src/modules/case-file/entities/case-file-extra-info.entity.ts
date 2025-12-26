import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file.entity';

@Entity('CaseFileExtraInfo')
export class CaseFileExtraInfo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'caseFileId', unique: true })
  caseFileId: number;

  @OneToOne(() => CaseFile, caseFile => caseFile.extraInfo, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'text', nullable: true })
  fees: string | null;

  @Column({ type: 'text', nullable: true })
  pendingActs: string | null;

  @Column({ type: 'text', nullable: true })
  identificationData: string | null;

  @Column({ type: 'text', nullable: true })
  challengedActs: string | null;

  @Column({ type: 'text', nullable: true })
  signature: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
