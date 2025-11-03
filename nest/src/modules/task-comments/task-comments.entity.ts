import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Task } from '../task/task.entity';
import { User } from '../users/users.entity';

@Entity('TaskComments')
export class TaskComments {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  comment: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ nullable: false })
  taskId: number;

  @ManyToOne(() => Task, task => task.taskComments)
  @JoinColumn({ name: 'taskId' })
  task: Task;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
