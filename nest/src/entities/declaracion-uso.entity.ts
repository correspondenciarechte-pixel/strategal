import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ExpedienteImpi } from './expedientes-impi.entity';

@Entity('DeclaracionUso')
export class DeclaracionUso {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ExpedienteImpi, expImpi => expImpi.declaracionesUso)
  @JoinColumn({ name: 'expedienteImpiId' })
  expedienteImpi: ExpedienteImpi;

  @Column({ type: 'boolean', default: false })
  isCumpleTercerAnio: boolean;

  @Column({ type: 'boolean', default: false })
  isPropuestaEnviada: boolean;

  @Column({ type: 'boolean', default: false })
  isAceptacionCliente: boolean;

  @Column({ type: 'boolean', default: false })
  isTramiteRealizado: boolean;

  @Column({ type: 'boolean', default: false })
  isNegativa: boolean;

  @Column({ type: 'date', nullable: true })
  fechaUso: Date;

  @CreateDateColumn()
  createdAt: Date;
}