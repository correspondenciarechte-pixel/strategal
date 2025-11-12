import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, } from 'typeorm';

@Entity()
export class NotificationRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  subjectId: string; 

  @Column()
  AuthId: string;

  @Column({ default: false })
  isSendToUsers: boolean;

  @Column({ default: false })
  isSendToClients: boolean;

  @Column()
  triggerType: number; 

  @Column({ nullable: true })
  frequency: string; 

  @Column({ nullable: true })
  eventKey: string; 

  @Column()
  channel: string; 

  @Column({ type: 'text' })
  template: string; 

  @Column({ type: 'timestamp', nullable: true })
  lastTriggerAt: Date;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}