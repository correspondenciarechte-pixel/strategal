import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Documento } from './documentos.entity';

@Entity('Suspensiones')
export class Suspension {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.suspensiones)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'varchar' })
  tipo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'date', nullable: true })
  fechaInicio: Date;

  @Column({ type: 'date', nullable: true })
  fechaFin: Date;

  @Column({ type: 'varchar', nullable: true })
  efectos: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Documento, documento => documento.suspension)
  documentos: Documento[];
}