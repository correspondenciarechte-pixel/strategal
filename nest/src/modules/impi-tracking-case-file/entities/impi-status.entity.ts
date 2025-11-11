import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { CaseFile } from '../../case-file/case-file.entity';
import { ImpiTrackingTable } from '../../impi-tracking-tables/entities/impi-tracking-table.entity';
import { ImpiTrackingHeader } from '../../impi-tracking-tables/entities/impi-tracking-header.entity';

@Entity('ImpiStatus')
@Index(['caseFile'], { unique: false })
export class ImpiStatus {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.impiStatuses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => ImpiTrackingTable, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'trackingTableId' })
  trackingTable: ImpiTrackingTable;

  @ManyToOne(() => ImpiTrackingHeader, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'trackingHeaderId' })
  trackingHeader: ImpiTrackingHeader;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @Column({ name: 'headerName', type: 'varchar', length: 255 })
  headerName: string;
}

