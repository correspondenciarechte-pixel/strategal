import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { JuicioTipo } from './enums/juicio-tipo.enum';
import { EtapaCdEstatal } from './etapas-cd-estatal.entity';

@Entity('CdEstatalJuiciosFamiliares')
export class CdEstatalJuiciosFamiliares {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'enum', enum: [JuicioTipo.SUCESORIO, JuicioTipo.DIVORCIO_MUTUO, JuicioTipo.OTRO] })
  tipo_juicio: JuicioTipo;

  @Column({ type: 'varchar', nullable: true })
  clasificacion_titular: string;

  @Column({ type: 'varchar', nullable: true })
  estatus: string;

  @Column({ type: 'varchar', nullable: true })
  link_carpeta: string;

  @CreateDateColumn({ name: 'fecha_creacion' })
  fecha_creacion: Date;

  @OneToMany(() => EtapaCdEstatal, etapa => etapa.cdEstatal)
  etapas: EtapaCdEstatal[];
}