import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ExpedienteImpi } from './expedientes-impi.entity';

@Entity('EtapasImpi')
export class EtapaImpi {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ExpedienteImpi, expImpi => expImpi.etapasImpi)
  @JoinColumn({ name: 'expedienteImpiId' })
  expedienteImpi: ExpedienteImpi;

  @Column({ type: 'varchar' })
  nombre: string;

  @Column({ type: 'date', nullable: true })
  fechaInicio: Date;

  @Column({ type: 'date', nullable: true })
  fechaTermino: Date;

  @Column({ type: 'boolean', default: false })
  isRespuestaImpiRecibida: boolean;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @CreateDateColumn()
  createdAt: Date;
}