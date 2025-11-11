import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImpiTrackingHeader } from '../../impi-tracking-tables/entities/impi-tracking-header.entity';
import { User } from '../../users/users.entity';
import { ImpiStatus } from './impi-status.entity';

@Entity('ImpiTrackingCaseFiles')
export class ImpiTrackingCaseFile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'trackingDate', type: 'timestamp' })
  trackingDate: Date;

  @Column({ name: 'comments', type: 'varchar', length: 255, nullable: true })
  comments?: string;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @ManyToOne(() => ImpiTrackingHeader, header => header.trackingCaseFiles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'trackingHeaderId' })
  trackingHeader: ImpiTrackingHeader;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'updateByUserId' })
  updateByUser: User;

  @OneToMany(() => ImpiStatus, status => status.caseFile)
  impiStatuses: ImpiStatus[];
}

