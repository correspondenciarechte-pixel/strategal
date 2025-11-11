import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { ImpiTrackingHeader } from './impi-tracking-header.entity';
import { ImpiStatus } from '../../impi-tracking-case-file/entities/impi-status.entity';

@Entity('ImpiTrackingTables')
export class ImpiTrackingTable {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'name', type: 'varchar', length: 150 })
  tableName: string;

  @Column({ name: 'description', type: 'varchar', length: 255, nullable: true })
  description?: string;

  @Column({ name: 'isActive', type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @OneToMany(() => ImpiTrackingHeader, header => header.trackingTable)
  headers: ImpiTrackingHeader[];

  @OneToMany(() => ImpiStatus, status => status.trackingTable)
  statuses: ImpiStatus[];
}

