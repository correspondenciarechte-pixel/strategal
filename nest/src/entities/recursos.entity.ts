import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Documento } from './documentos.entity';

@Entity('Recursos')
export class Recurso {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.recursos)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'varchar' })
  tipo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'date', nullable: true })
  fechaInterposicion: Date;

  @Column({ type: 'varchar', nullable: true })
  estado: string;

  @Column({ type: 'int', nullable: true })
  expedienteRelacionadoId: number;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Documento, documento => documento.recurso)
  documentos: Documento[];
}