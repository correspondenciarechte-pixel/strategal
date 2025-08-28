import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { User } from '../users/users.entity';

@Entity('Roles')
export class Role {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'int' })
  accessLevel: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => User, user => user.role)
  users: User[];
}