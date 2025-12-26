import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn, Index, ManyToMany, JoinTable, OneToOne } from 'typeorm';
import { Client } from '../client/client.entity'
import { User } from '../users/users.entity';
import { Document } from '../document/document.entity';
import { Task } from '../task/task.entity';
import { Alert } from '../alert/alert.entity';
import { CaseFileRequirement } from './case-file-requirement.entity';
import { Subject } from '../subject/subject.entity';
import { Authority } from '../authority/authority.entity';
import { TrackingCaseFile } from '../TrackingCaseFile/entities/tracking-case-file.entity';
import { Room } from '../rooms/room.entity';
import { IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { CaseFileExtraInfo } from './entities/case-file-extra-info.entity';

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

    @IsOptional()
    @Transform(({ value }) => {
      if (value === 'true') return true;
      if (value === 'false') return false;
      return value;
    })
  @Column({ type: 'boolean', nullable: true, default: null })
  isLandlord: boolean | null; 
  
  @Column({ type: 'varchar', nullable: true })
  caseNumber: string | null;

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

  @Column({ type: 'boolean', default: false, comment: 'Indica si el caso está rezagado' })
  isOverdue: boolean;

  @Column({ type: 'date', nullable: true })
  lastUpdateDate: Date;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @Column({ type: 'boolean', nullable: true })
  isDirectAppeal: boolean | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Document, document => document.caseFile)
  documents: Document[];

  @OneToMany(() => Task, task => task.caseFile)
  tasks: Task[];

  @OneToMany(() => Alert, alert => alert.caseFile)
  alerts: Alert[];

  @OneToMany(() => CaseFileRequirement, req => req.caseFile, { cascade: true })
  requirements: CaseFileRequirement[];

  @OneToMany(() => TrackingCaseFile, tracking => tracking.caseFile)
  trackingCaseFiles: TrackingCaseFile[];

  @OneToOne(() => CaseFileExtraInfo, extra => extra.caseFile, { cascade: true, nullable: true })
  extraInfo?: CaseFileExtraInfo | null;


}
