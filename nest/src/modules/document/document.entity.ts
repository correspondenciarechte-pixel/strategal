import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { File } from '../file/file.entity';
import { Task } from '../task/task.entity';
import { DocumentType } from '../document-type/document-type.entity';

@Entity('Documents')
export class Document {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.documents, { nullable: true })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => DocumentType, documentType => documentType.documents)
  @JoinColumn({ name: 'documentTypeId' })
  documentType: DocumentType;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'varchar', nullable: true })
  category: string;

  @Column({ type: 'varchar', nullable: true })
  folderLink: string;

  @Column({ type: 'boolean', default: false })
  isDelivered: boolean;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => File, file => file.document)
  files: File[];

  @ManyToOne(() => Task, task => task.documents)
  @JoinColumn({ name: 'taskId' })
  task: Task;
}