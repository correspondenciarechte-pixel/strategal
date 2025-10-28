import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, } from 'typeorm';
import { Authority } from '../../authority/authority.entity';
import { Subject } from '../../subject/subject.entity';

@Entity('Tracking_headers')
export class TrackingHeader {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'headerName', type: 'varchar', length: 255 })
  headerName: string;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @Column({ name: 'authorityId' })
  authorityId: number;

  @ManyToOne(() => Authority, { eager: false })
  @JoinColumn({ name: 'authorityId' })
  authority: Authority;

  @Column({ name: 'subjectId' })
  subjectId: number;

  @ManyToOne(() => Subject, { eager: false })
  @JoinColumn({ name: 'subjectId' })
  subject: Subject;
}