import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { JuicioTipo } from './enums/juicio-tipo.enum';
import { EtapaCdEstatalCivilesMercantiles } from './etapas-cd-estatal-civiles-mercantiles.entity';

@Entity('CdEstatalCivilesMercantiles')
export class CdEstatalCivilesMercantiles {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'enum', enum: [JuicioTipo.CIVIL, JuicioTipo.MERCANTIL, JuicioTipo.ORAL_MERCANTIL, JuicioTipo.EJECUTIVO, JuicioTipo.OTRO] })
  tipo_juicio: JuicioTipo;

  @Column({ type: 'varchar', nullable: true })
  clasificacion_titular: string;

  @Column({ type: 'varchar', nullable: true })
  estatus: string;

  @Column({ type: 'varchar', nullable: true })
  link_carpeta: string;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion: Date;

  @OneToMany(() => EtapaCdEstatalCivilesMercantiles, etapa => etapa.cdEstatal)
  etapas: EtapaCdEstatalCivilesMercantiles[];
}