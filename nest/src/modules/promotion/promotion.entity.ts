import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, Index } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { Document } from '../document/document.entity';

@Entity('Promotions')
@Index(['caseFile', 'status'])
export class Promotion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.promotions)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'date', nullable: true })
  submissionDate: Date;

  @Column({ type: 'varchar', nullable: true })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Document, document => document.promotion)
  documents: Document[];
}