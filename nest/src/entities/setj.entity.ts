import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CumplimientosTjajal } from './cumplimientos-tjajal.entity';

@Entity('Setj')
export class Setj {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CumplimientosTjajal, cumplimiento => cumplimiento.setj)
  @JoinColumn({ name: 'cumplimientoId' })
  cumplimiento: CumplimientosTjajal;

  @Column({ type: 'boolean', default: false })
  isVinculado: boolean;

  @Column({ type: 'date', nullable: true })
  fechaVinculacion: Date;

  @Column({ type: 'text', nullable: true })
  autoridades: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string;
}