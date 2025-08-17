import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ExpedienteImpi } from './expedientes-impi.entity';

@Entity('RenovacionesMarca')
export class RenovacionMarca {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ExpedienteImpi, expImpi => expImpi.renovacionesMarca)
  @JoinColumn({ name: 'expedienteImpiId' })
  expedienteImpi: ExpedienteImpi;

  @Column({ type: 'boolean', default: false })
  isVencimientoCercano: boolean;

  @Column({ type: 'boolean', default: false })
  isPropuestaRenovacionEnviada: boolean;

  @Column({ type: 'boolean', default: false })
  isAceptacionCliente: boolean;

  @Column({ type: 'boolean', default: false })
  isTramiteRealizado: boolean;

  @Column({ type: 'boolean', default: false })
  isNegativa: boolean;

  @Column({ type: 'date', nullable: true })
  fechaRenovacion: Date;

  @CreateDateColumn()
  createdAt: Date;
}