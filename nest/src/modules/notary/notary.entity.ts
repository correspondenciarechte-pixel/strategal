import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { NotarialTerm } from '../notarial-term/notarial-term.entity';

@Entity('Notaries')
export class Notary {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar', nullable: true })
  contact: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => NotarialTerm, term => term.notary)
  notarialTerms: NotarialTerm[];
}