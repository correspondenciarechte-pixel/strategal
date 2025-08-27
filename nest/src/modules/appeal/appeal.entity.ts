import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { Document } from '../document/document.entity';

@Entity('Appeals')
export class Appeal {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.appeals)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'date', nullable: true })
  filingDate: Date;

  @Column({ type: 'varchar', nullable: true })
  status: string;

  @Column({ type: 'int', nullable: true })
  relatedCaseFileId: number;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Document, document => document.appeal)
  documents: Document[];
}