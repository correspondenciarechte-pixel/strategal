import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn, Index, ManyToMany, JoinTable } from 'typeorm';
import { Client } from '../client/client.entity'
import { User } from '../users/users.entity';
import { Document } from '../document/document.entity';
import { Task } from '../task/task.entity';
import { LegalTerm } from '../legal-term/legal-term.entity';
import { Alert } from '../alert/alert.entity';
import { Communication } from '../communication/communication.entity';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';
import { CorporateControl } from '../corporate-control/corporate-control.entity';
import { CaseFileRequirement } from './case-file-requirement.entity';
import { Subject } from '../subject/subject.entity';
import { Authority } from '../authority/authority.entity';
import { TrackingCaseFile } from '../TrackingCaseFile/entities/tracking-case-file.entity';
import { ImpiStatus } from '../impi-tracking-case-file/entities/impi-status.entity';
import { Room } from '../rooms/room.entity';

@Entity('CaseFiles')
@Index(['caseNumber'])
@Index(['lastUpdateDate'])
export class CaseFile {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Client, client => client.caseFiles)
  @JoinColumn({ name: 'clientId' })
  client: Client;

  @ManyToOne(() => Subject, subject => subject.caseFiles)
  @JoinColumn({ name: 'subjectId' })
  subject: Subject;

  @ManyToOne(() => Authority, authority => authority.caseFiles)
  @JoinColumn({ name: 'authorityId' })
  authority: Authority;

  @ManyToOne(() => Room, room => room.caseFiles, { nullable: true })
  @JoinColumn({ name: 'roomId' })
  room: Room;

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

  @OneToMany(() => TrackingCaseFile, tracking => tracking.caseFile)
  trackingCaseFiles: TrackingCaseFile[];

  @OneToMany(() => ImpiStatus, impiStatus => impiStatus.caseFile)
  impiStatuses: ImpiStatus[];

}