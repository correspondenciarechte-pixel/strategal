import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class NotificationRule {
  @PrimaryGeneratedColumn()
  Id: number;

  @Column({ type: 'int' }) 
  SubjectId: number;

  @Column({ type: 'int' })
  AuthId: number;

  @Column({ type: 'boolean', default: false, nullable: true })
  IsSendToUsers: boolean;

  @Column({ type: 'boolean', default: false, nullable: true })
  IsSendToClients: boolean;

  @Column({ type: 'int' })
  TriggerType: number;

  @Column({ type: 'varchar', nullable: true })
  Frequency: string;

  @Column({ type: 'varchar', nullable: true })
  EventKey: string;

  @Column('simple-array') 
  Channel: string[]; 

  @Column({ type: 'text' })
  Template: string;

  @Column({ type: 'boolean', default: true })
  IsActive: boolean;

  @Column({ type: 'datetime', nullable: true })
  LastTriggerAt: Date;

  @Column({ type: 'int', nullable: true })
  TableId: number;

  @Column({ type: 'int', nullable: true })
  HeaderId: number;

  @Column({ type: 'boolean', default: false })
  IsTrackingTable: boolean;

  @Column({ type: 'int', nullable: true })
  DaysBeforeLag: number;

  @Column({ type: 'int', nullable: true })
  DaysAfterLag: number;
}