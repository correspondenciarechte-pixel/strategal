import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToOne, JoinColumn } from 'typeorm';
import { Client } from '../client/client.entity';
import { Requirement } from '../requirement/requirement.entity';

@Entity('Proposals')
export class Proposal {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Client, client => client.proposals)
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @Column({ type: 'date', nullable: true })
  sentDate: Date;

  @Column({ type: 'boolean', default: false })
  isAccepted: boolean;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  amount: number;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @OneToOne(() => Requirement, requirement => requirement.proposal)
  @JoinColumn()
  requirement: Requirement;
}