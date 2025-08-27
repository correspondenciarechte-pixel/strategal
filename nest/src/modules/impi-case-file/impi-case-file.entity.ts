import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { Client } from '../client/client.entity';
import { User } from '../users/users.entity';
import { ImpiStage } from '../impi-stage/impi-stage.entity';
import { ImpiTicket } from '../impi-ticket/impi-ticket.entity';
import { ImpiAlert } from '../impi-alerts/impi-alerts.entity';
import { DeclarationOfUse } from '../declaration-of-use/declaration-of-use.entity';
import { BrandRenewal } from '../brand-renewal/brand-renewal.entity';

@Entity('ImpiCaseFiles')
export class ImpiCaseFile {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.impiCaseFiles)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => Client, client => client.impiCaseFiles)
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @ManyToOne(() => User, user => user.impiCaseFiles)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'boolean', default: false })
  isProposalAccepted: boolean;

  @Column({ type: 'boolean', default: false })
  isChecklistComplete: boolean;

  @Column({ type: 'boolean', default: false })
  isCsfReceived: boolean;

  @Column({ type: 'boolean', default: false })
  isAdvanceReceived: boolean;

  @Column({ type: 'boolean', default: false })
  isPreRegistrationDone: boolean;

  @Column({ type: 'boolean', default: false })
  isVoboApproved: boolean;

  @Column({ type: 'boolean', default: false })
  isRegistrationSubmitted: boolean;

  @Column({ type: 'boolean', default: false })
  isAcknowledgmentSaved: boolean;

  @Column({ type: 'varchar', nullable: true })
  adminStatus: string;

  @Column({ type: 'boolean', default: false })
  isInUseMonitoring: boolean;

  @Column({ type: 'boolean', default: false })
  isInRenewal: boolean;

  @ManyToOne(() => CaseFile, { nullable: true })
  @JoinColumn({ name: 'relatedTfjaCaseFileId' })
  relatedTfjaCaseFile: CaseFile;

  @Column({ type: 'date', nullable: true })
  startDate: Date;

  @Column({ type: 'date', nullable: true })
  registrationDate: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => ImpiStage, stage => stage.impiCaseFile)
  impiStages: ImpiStage[];

  @OneToMany(() => ImpiTicket, ticket => ticket.impiCaseFile)
  impiTickets: ImpiTicket[];

  @OneToMany(() => ImpiAlert, alert => alert.impiCaseFile)
  impiAlerts: ImpiAlert[];

  @OneToMany(() => DeclarationOfUse, declaration => declaration.impiCaseFile)
  declarationOfUses: DeclarationOfUse[];

  @OneToMany(() => BrandRenewal, renewal => renewal.impiCaseFile)
  brandRenewals: BrandRenewal[];
}