import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { ImpiTrackingTable } from './impi-tracking-table.entity';
import { ImpiTrackingCaseFile } from '../../impi-tracking-case-file/entities/impi-tracking-case-file.entity';

@Entity('ImpiTrackingHeaders')
export class ImpiTrackingHeader {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ImpiTrackingTable, table => table.headers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'trackingTableId' })
  trackingTable: ImpiTrackingTable;

  @Column({ name: 'headerName', type: 'varchar', length: 255 })
  headerName: string;

  @Column({ name: 'displayOrder', type: 'int', default: 0 })
  displayOrder: number;

  @Column({ name: 'color', type: 'varchar', length: 50, nullable: true, default: null })
  color: string | null;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @OneToMany(() => ImpiTrackingCaseFile, trackingCaseFile => trackingCaseFile.trackingHeader)
  trackingCaseFiles: ImpiTrackingCaseFile[];
}

