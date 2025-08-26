import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Notary } from '../notary/notary.entity';
import { NotarialAct } from '../notarial-act/notarial-act.entity';

@Entity('NotarialTerms')
export class NotarialTerm {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Notary, notary => notary.notarialTerms)
  @JoinColumn({ name: 'notaryId' })
  notary: Notary;

  @ManyToOne(() => NotarialAct, act => act.notarialTerms)
  @JoinColumn({ name: 'actId' })
  act: NotarialAct;

  @Column({ type: 'int', nullable: true })
  certifiedCopyTermInDays: number;

  @Column({ type: 'int', nullable: true })
  testimonyTermInDays: number;

  @Column({ type: 'text', nullable: true })
  notes: string;
}