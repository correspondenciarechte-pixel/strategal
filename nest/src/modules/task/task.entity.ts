import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, OneToMany } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';
import { StatusTask } from '../status-task/status-task.entity';
import { Requirement } from '../requirement/requirement.entity';
import { Document } from '../document/document.entity';

@Entity('Tasks')
export class Task {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.tasks)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'varchar' })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @ManyToOne(() => User, user => user.tasks)
  @JoinColumn({ name: 'assignedToId' })
  assignedTo: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'assignedById' })
  assignedBy: User;

  @Column({ type: 'date', nullable: true })
  dueDate: Date;

  @ManyToOne(() => StatusTask, statusTask => statusTask.tasks)
  @JoinColumn({ name: 'statusTaskId' })
  statusTask: StatusTask;

  @Column({ type: 'varchar', nullable: true })
  priority: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'datetime', nullable: true })
  closedAt: Date;

  @OneToMany(() => Document, document => document.task)
  documents: Document[];

  @OneToMany(() => Requirement, requirement => requirement.task)
  requirements: Requirement[];
}