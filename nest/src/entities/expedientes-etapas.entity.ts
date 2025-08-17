import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Abogado } from './abogados.entity';
import { Documento } from './documentos.entity';
import { OneToMany } from 'typeorm';

@Entity('ExpedientesEtapas')
export class ExpedienteEtapa {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.etapas)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'varchar' })
  nombre: string;

  @Column({ type: 'varchar', nullable: true })
  subetapa: string;

  @Column({ type: 'date', nullable: true })
  fecha: Date;

  @Column({ type: 'text', nullable: true })
  notas: string;

  @ManyToOne(() => Abogado, abogado => abogado.etapasCreadas)
  @JoinColumn({ name: 'createdBy' })
  createdBy: Abogado;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Documento, documento => documento.etapa)
  documentos: Documento[];
}