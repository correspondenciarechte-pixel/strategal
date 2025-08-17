import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Tarea } from './tareas.entity';
import { Abogado } from './abogados.entity';

@Entity('Tesoreria')
export class Tesoreria {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Tarea)
  @JoinColumn({ name: 'expedienteId' })
  tarea: Tarea;

  @ManyToOne(() => Abogado)
  @JoinColumn({ name: 'abogadoSolicitanteId' })
  abogadoSolicitante: Abogado;

  @ManyToOne(() => Abogado)
  @JoinColumn({ name: 'asignadoA' })
  asignadoA: Abogado;

  @Column({ type: 'boolean', default: false })
  esPagoConFactura: boolean;

  @Column({ type: 'boolean', default: false })
  enviadoATesoreria: boolean;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({ type: 'datetime', nullable: true })
  fechaCierre: Date;
}