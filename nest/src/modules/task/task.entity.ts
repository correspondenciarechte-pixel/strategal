import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, OneToMany } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';
import { StatusTask } from '../status-task/status-task.entity';
import { Requirement } from '../requirement/requirement.entity';
import { Document } from '../document/document.entity';
import { Instructions } from '../instructions/instructions.entity';
import { TaskComments } from '../task-comments/task-comments.entity';
import { Priority } from '../priority/priority.entity';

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

  @Column({ type: 'longtext', nullable: true })
  policiesAndProcedures: string;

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

  @ManyToOne(() => Priority, priority => priority.tasks)
  @JoinColumn({ name: 'priorityId' })
  priority: Priority;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'datetime', nullable: true })
  closedAt: Date;

  @OneToMany(() => Document, document => document.task)
  documents: Document[];

  @OneToMany(() => Requirement, requirement => requirement.task)
  requirements: Requirement[];

  @OneToMany(() => Instructions, instructions => instructions.task)
  instructions: Instructions[];

  @OneToMany(() => TaskComments, taskComments => taskComments.task)
  taskComments: TaskComments[];
}