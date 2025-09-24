import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { Subject } from '../subject/subject.entity';

@Entity('Authorities')
export class Authority {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar', nullable: true })
  type: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @ManyToOne(() => Subject, subject => subject.authorities)
  @JoinColumn({ name: 'subjectId' })
  subject: Subject;

  @ManyToOne(() => CaseFile, caseFile => caseFile.authorities)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;
}