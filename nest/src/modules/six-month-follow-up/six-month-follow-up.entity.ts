import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';

@Entity('SixMonthFollowUps')
export class SixMonthFollowUp {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ImpiCaseFile)
  @JoinColumn({ name: 'impiCaseFileId' })
  impiCaseFile: ImpiCaseFile;

  @Column({ type: 'date', nullable: true })
  lastResponseDate: Date;

  @Column({ type: 'boolean', default: false })
  noResponseInSixMonths: boolean;

  @Column({ type: 'boolean', default: false })
  brandGranted: boolean;

  @Column({ type: 'boolean', default: false })
  optsForTfjaNullity: boolean;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @CreateDateColumn({ name: 'registration_date' })
  registrationDate: Date;
}