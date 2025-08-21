import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { NotarialTerm } from '../notarial-term/notarial-term.entity';

@Entity('NotarialAct')
export class NotarialAct {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  name: string;

  @OneToMany(() => NotarialTerm, term => term.act)
  notarialTerms: NotarialTerm[];
}