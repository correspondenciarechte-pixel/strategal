import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { JuicioTipo } from './enums/juicio-tipo.enum';
import { EtapaCdJudicial } from './etapas-cd-judicial.entity';

@Entity('CdJudicial')
export class CdJudicial {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'enum', enum: [JuicioTipo.AMPARO_INDIRECTO, JuicioTipo.AMPARO_DIRECTO] })
  tipo_juicio: JuicioTipo;

  @Column({ type: 'text', nullable: true })
  juicio_origen: string;

  @Column({ type: 'varchar', nullable: true })
  clasificacion_titular: string;

  @Column({ type: 'varchar', nullable: true })
  estatus: string;

  @Column({ type: 'varchar', nullable: true })
  link_carpeta: string;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion: Date;

  @OneToMany(() => EtapaCdJudicial, etapa => etapa.cdJudicial)
  etapas: EtapaCdJudicial[];
}