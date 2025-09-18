import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn, Index, ManyToMany, JoinTable } from 'typeorm';
import { Module } from '../../enums/module.enum';
import { Client } from '../client/client.entity'
import { User } from '../users/users.entity';
import { CaseFileStage } from '../case-file-stage/case-file-stage.entity';
import { Promotion } from '../promotion/promotion.entity';
import { Appeal } from '../appeal/appeal.entity';
import { Suspension } from '../suspension/suspension.entity';
import { Document } from '../document/document.entity';
import { Task } from '../task/task.entity';
import { LegalTerm } from '../legal-term/legal-term.entity';
import { Alert } from '../alert/alert.entity';
import { Communication } from '../communication/communication.entity';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';
import { CorporateControl } from '../corporate-control/corporate-control.entity';
import { CaseFileRequirement } from './case-file-requirement.entity';

@Entity('CaseFiles')
@Index(['module', 'caseNumber'])
// @Index(['user'])
@Index(['lastUpdateDate'])
export class CaseFile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: Module })
  module: Module;

  @ManyToOne(() => Client, client => client.caseFiles)
  @JoinColumn({ name: 'clientId' })
  client: Client;

  // @ManyToOne(() => User, user => user.caseFiles)
  // @JoinColumn({ name: 'userId' })
  // user: User;

  @ManyToMany(() => User, user => user.caseFiles)
  @JoinTable({
  name: 'casefile_users', // tabla intermedia
  joinColumn: { name: 'casefile_id', referencedColumnName: 'id' },
  inverseJoinColumn: { name: 'user_id', referencedColumnName: 'id' },
  })
  users: User[];


  @Column({ type: 'varchar' })
  caseNumber: string;

  @Column({ type: 'varchar', nullable: true })
  courtroom: string;

  @Column({ type: 'varchar', nullable: true })
  location: string;

  @Column({ type: 'varchar', nullable: true })
  currentStage: string;

  @Column({ type: 'varchar', nullable: true })
  caseStatus: string;

  @Column({ type: 'varchar', nullable: true })
  statusColor: string;

  @Column({ type: 'date', nullable: true })
  filingDate: Date;

  @Column({ type: 'date', nullable: true })
  lastUpdateDate: Date;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => CaseFileStage, stage => stage.caseFile)
  stages: CaseFileStage[];

  @OneToMany(() => Promotion, promotion => promotion.caseFile)
  promotions: Promotion[];

  @OneToMany(() => Appeal, appeal => appeal.caseFile)
  appeals: Appeal[];

  @OneToMany(() => Suspension, suspension => suspension.caseFile)
  suspensions: Suspension[];

  @OneToMany(() => Document, document => document.caseFile)
  documents: Document[];

  @OneToMany(() => Task, task => task.caseFile)
  tasks: Task[];

  @OneToMany(() => LegalTerm, legalTerm => legalTerm.caseFile)
  legalTerms: LegalTerm[];

  @OneToMany(() => Alert, alert => alert.caseFile)
  alerts: Alert[];

  @OneToMany(() => Communication, communication => communication.caseFile)
  communications: Communication[];

  @OneToMany(() => TjajalCompliance, compliance => compliance.caseFile)
  tjajalCompliances: TjajalCompliance[];

  @OneToMany(() => ImpiCaseFile, expImpi => expImpi.caseFile)
  impiCaseFiles: ImpiCaseFile[];

  @OneToMany(() => CorporateControl, controlCorp => controlCorp.caseFile)
  corporateControls: CorporateControl[];

  @OneToMany(() => CaseFileRequirement, req => req.caseFile, { cascade: true })
  requirements: CaseFileRequirement[];

}