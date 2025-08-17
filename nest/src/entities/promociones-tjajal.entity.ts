import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CumplimientosTjajal } from './cumplimientos-tjajal.entity';

@Entity('PromocionesTjajal')
export class PromocionTjajal {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CumplimientosTjajal, cumplimiento => cumplimiento.promocionesTjajal)
  @JoinColumn({ name: 'cumplimientoId' })
  cumplimiento: CumplimientosTjajal;

  @Column({ type: 'varchar', nullable: true })
  actosPendientes: string;

  @Column({ type: 'date', nullable: true })
  fechaSentencia: Date;

  @Column({ type: 'date', nullable: true })
  fechaCausaEstado: Date;

  @Column({ type: 'text', nullable: true })
  observaciones: string;
}