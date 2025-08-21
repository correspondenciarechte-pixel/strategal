import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { Client } from '../client/client.entity';
import { User } from '../users/users.entity';
import { CorporatePayment } from '../corporate-payment/corporate-payment.entity';
import { Deed } from '../deed/deed.entity';
import { CorporateFollowUp } from '../corporate-follow-up/corporate-follow-up.entity';

@Entity('CorporateControls')
export class CorporateControl {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.corporateControls)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => Client, client => client.corporateControls)
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @ManyToOne(() => User, user => user.corporateControls)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'boolean', default: false })
  isProposalAccepted: boolean;

  @Column({ type: 'date', nullable: true })
  requirementsReceptionDate: Date;

  @Column({ type: 'varchar', nullable: true })
  matterType: string;

  @Column({ type: 'boolean', default: false })
  isClientInitialPayment: boolean;

  @Column({ type: 'boolean', default: false })
  isNotaryPayment: boolean;

  @Column({ type: 'date', nullable: true })
  notaryPaymentDate: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => CorporatePayment, payment => payment.control)
  payments: CorporatePayment[];

  @OneToMany(() => Deed, deed => deed.control)
  deeds: Deed[];

  @OneToMany(() => CorporateFollowUp, followUp => followUp.control)
  followUp: CorporateFollowUp[];
}