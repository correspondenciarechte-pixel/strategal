import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';

@Entity('ImpiStages')
export class ImpiStage {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ImpiCaseFile, expImpi => expImpi.impiStages)
  @JoinColumn({ name: 'impiCaseFileId' })
  impiCaseFile: ImpiCaseFile;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'date', nullable: true })
  startDate: Date;

  @Column({ type: 'date', nullable: true })
  endDate: Date;

  @Column({ type: 'boolean', default: false })
  isImpiResponseReceived: boolean;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @CreateDateColumn()
  createdAt: Date;
}