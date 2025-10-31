import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, } from 'typeorm';
import { Authority } from '../../authority/authority.entity';
import { Subject } from '../../subject/subject.entity';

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