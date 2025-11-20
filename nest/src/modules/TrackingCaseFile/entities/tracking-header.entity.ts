import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Authority } from '../../authority/authority.entity';
import { Subject } from '../../subject/subject.entity';

export enum TrackingHeaderValueMode {
  DATE = 'DATE',
  TEXT = 'TEXT',
  BOTH = 'BOTH',
}

@Entity('TrackingHeaders')
export class TrackingHeader {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'headerName', type: 'varchar', length: 255 })
  headerName: string;

  @Column({ name: 'color', type: 'varchar', length: 50, nullable: true, default: null })
  color: string | null;

  @Column({ name: 'displayOrder', type: 'int', nullable: true, default: 0 })
  displayOrder: number;

  @Column({
    name: 'valueMode',
    type: 'enum',
    enum: TrackingHeaderValueMode,
    default: TrackingHeaderValueMode.BOTH,
  })
  valueMode: TrackingHeaderValueMode;

  @Column({ name: 'lagDays', type: 'int', nullable: true, default: null, comment: 'Días hábiles de rezago permitidos para este header' })
  lagDays: number | null;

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