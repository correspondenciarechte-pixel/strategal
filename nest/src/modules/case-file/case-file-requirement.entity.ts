import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { CaseFile } from './case-file.entity';
import { Document } from '../document/document.entity';

@Entity('CaseFileRequirements')
export class CaseFileRequirement {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.requirements, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column()
  caseFileId: number;

  @Column({ type: 'varchar' })
  requirementType: string;

  @ManyToOne(() => Document, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'documentId' })
  document: Document;

  @Column({ nullable: true })
  documentId: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
