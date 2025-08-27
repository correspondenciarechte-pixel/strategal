import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';

@Entity('ImpiTickets')
export class ImpiTicket {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ImpiCaseFile, expImpi => expImpi.impiTickets)
  @JoinColumn({ name: 'impiCaseFileId' })
  impiCaseFile: ImpiCaseFile;

  @Column({ type: 'date', nullable: true })
  ticketDate: Date;

  @Column({ type: 'varchar', nullable: true })
  folio: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'boolean', default: false })
  isResponseReceived: boolean;

  @Column({ type: 'date', nullable: true })
  responseDate: Date;

  @Column({ type: 'text', nullable: true })
  observations: string;
}