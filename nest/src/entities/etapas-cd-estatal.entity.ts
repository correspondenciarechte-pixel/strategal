import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { CdEstatalJuiciosFamiliares } from './cd-estatal-juicios-familiares.entity';
import { Abogado } from './abogados.entity';

@Entity('EtapasCdEstatal')
export class EtapaCdEstatal {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CdEstatalJuiciosFamiliares, cdEstatal => cdEstatal.etapas)
  @JoinColumn({ name: 'cdEstatalId' })
  cdEstatal: CdEstatalJuiciosFamiliares;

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