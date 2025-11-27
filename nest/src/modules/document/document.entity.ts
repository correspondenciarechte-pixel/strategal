import { Entity, PrimaryGeneratedColumn, Column, OneToOne, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { File } from '../file/file.entity';
import { Task } from '../task/task.entity';
import { DocumentType } from '../document-type/document-type.entity';
import { User } from '../users/users.entity';

@Entity('Documents')
export class Document {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.documents, { nullable: true })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => DocumentType, documentType => documentType.documents, { nullable: true })
  @JoinColumn({ name: 'documentTypeId' })
  documentType: DocumentType;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToOne(() => File, file => file.document)
  file: File;

  @ManyToOne(() => Task, task => task.documents)
  @JoinColumn({ name: 'taskId' })
  task: Task;

  @ManyToOne(() => Document, document => document.versions, { nullable: true })
  @JoinColumn({ name: 'documentFatherId' })
  documentFather: Document;

  @OneToMany(() => Document, document => document.documentFather)
  versions: Document[];

  @Column({ type: 'int', default: 1 })
  version: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'uploadedBy' })
  uploadedBy: User;

  @Column({ type: 'varchar', nullable: true })
  uploadBatchId: string;
}