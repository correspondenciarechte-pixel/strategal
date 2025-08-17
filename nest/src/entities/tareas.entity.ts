import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Abogado } from './abogados.entity';

@Entity('Tareas')
export class Tarea {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.tareas)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'varchar' })
  titulo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @ManyToOne(() => Abogado, abogado => abogado.tareas)
  @JoinColumn({ name: 'asignadoA' })
  asignadoA: Abogado;

  @Column({ type: 'date', nullable: true })
  fechaVencimiento: Date;

  @Column({ type: 'varchar', nullable: true })
  estado: string;

  @Column({ type: 'varchar', nullable: true })
  prioridad: string;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'datetime', nullable: true })
  closedAt: Date;
}