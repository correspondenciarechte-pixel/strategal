import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Abogado } from './abogados.entity';
import { Expediente } from './expedientes.entity';

@Entity('Comunicaciones')
export class Comunicacion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Abogado, abogado => abogado.comunicaciones)
  @JoinColumn({ name: 'abogadoId' })
  abogado: Abogado;

  @ManyToOne(() => Expediente, expediente => expediente.comunicaciones)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'datetime' })
  fecha: Date;

  @Column({ type: 'varchar' })
  medio: string;

  @Column({ type: 'text' })
  mensaje: string;
}