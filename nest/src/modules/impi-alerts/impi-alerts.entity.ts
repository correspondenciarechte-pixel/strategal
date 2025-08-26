import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';

@Entity('ImpiAlerts')
export class ImpiAlert {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ImpiCaseFile, caseFile => caseFile.impiAlerts)
  @JoinColumn({ name: 'impiCaseFileId' })
  impiCaseFile: ImpiCaseFile;

  @Column({ type: 'varchar', nullable: true })
  type: string;

  @Column({ type: 'date', nullable: true })
  alertDate: Date;

  @Column({ type: 'text', nullable: true })
  actionTaken: string;

  @Column({ type: 'boolean', default: false })
  isResolved: boolean;

  @CreateDateColumn()
  createdAt: Date;
}