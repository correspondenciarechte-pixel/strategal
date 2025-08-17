import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ExpedienteImpi } from './expedientes-impi.entity';

@Entity('TicketsImpi')
export class TicketImpi {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ExpedienteImpi, expImpi => expImpi.ticketsImpi)
  @JoinColumn({ name: 'expedienteImpiId' })
  expedienteImpi: ExpedienteImpi;

  @Column({ type: 'date', nullable: true })
  fechaTicket: Date;

  @Column({ type: 'varchar', nullable: true })
  folio: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'boolean', default: false })
  isRespuestaRecibida: boolean;

  @Column({ type: 'date', nullable: true })
  fechaRespuesta: Date;

  @Column({ type: 'text', nullable: true })
  observaciones: string;
}