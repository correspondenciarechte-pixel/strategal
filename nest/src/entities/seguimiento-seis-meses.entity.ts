import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ExpedienteImpi } from './expedientes-impi.entity';

@Entity('SeguimientoSeisMeses')
export class SeguimientoSeisMeses {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ExpedienteImpi)
  @JoinColumn({ name: 'expedienteImpiId' })
  expedienteImpi: ExpedienteImpi;

  @Column({ type: 'date', nullable: true })
  fechaUltimaRespuesta: Date;

  @Column({ type: 'boolean', default: false })
  sinRespuestaSeisMeses: boolean;

  @Column({ type: 'boolean', default: false })
  marcaConcedida: boolean;

  @Column({ type: 'boolean', default: false })
  optaNulidadTFJA: boolean;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @CreateDateColumn({ name: 'fecha_registro' })
  fechaRegistro: Date;
}