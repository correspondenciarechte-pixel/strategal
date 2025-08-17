import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { CdJudicial } from './cd-judicial.entity';
import { Abogado } from './abogados.entity';
import { JuicioTipo } from './enums/juicio-tipo.enum';

@Entity('EtapasCdJudicial')
export class EtapaCdJudicial {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CdJudicial, cdJudicial => cdJudicial.etapas)
  @JoinColumn({ name: 'cdJudicialId' })
  cdJudicial: CdJudicial;

  @Column({ type: 'enum', enum: [JuicioTipo.AMPARO_INDIRECTO, JuicioTipo.AMPARO_DIRECTO] })
  tipo_juicio: JuicioTipo;

  @Column({ type: 'varchar', nullable: true })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'date', nullable: true })
  fecha_inicio: Date;

  @Column({ type: 'date', nullable: true })
  fecha_fin: Date;

  @Column({ type: 'varchar', nullable: true })
  estatus: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @ManyToOne(() => Abogado)
  @JoinColumn({ name: 'createdBy' })
  createdBy: Abogado;

  @CreateDateColumn()
  createdAt: Date;
}