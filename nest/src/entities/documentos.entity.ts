import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Promocion } from './promociones.entity';
import { Recurso } from './recursos.entity';
import { Suspension } from './suspensiones.entity';
import { ExpedienteEtapa } from './expedientes-etapas.entity';
import { Archivo } from './archivos.entity';

@Entity('Documentos')
export class Documento {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.documentos, { nullable: true })
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @ManyToOne(() => Promocion, promocion => promocion.documentos, { nullable: true })
  @JoinColumn({ name: 'promocionId' })
  promocion: Promocion;

  @ManyToOne(() => Recurso, recurso => recurso.documentos, { nullable: true })
  @JoinColumn({ name: 'recursoId' })
  recurso: Recurso;

  @ManyToOne(() => Suspension, suspension => suspension.documentos, { nullable: true })
  @JoinColumn({ name: 'suspensionId' })
  suspension: Suspension;

  @ManyToOne(() => ExpedienteEtapa, etapa => etapa.documentos, { nullable: true })
  @JoinColumn({ name: 'etapaId' })
  etapa: ExpedienteEtapa;

  @Column({ type: 'varchar' })
  tipo: string;

  @Column({ type: 'varchar', nullable: true })
  categoria: string; 

  @Column({ type: 'varchar', nullable: true })
  linkCarpeta: string; 

  @Column({ type: 'boolean', default: false })
  isEntregado: boolean;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Archivo, archivo => archivo.documento)
  archivos: Archivo[];
}