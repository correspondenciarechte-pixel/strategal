import { Entity, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { CumplimientosTjajal } from './cumplimientos-tjajal.entity';
import { Autoridad } from './autoridades.entity';

@Entity('CumplimientoAutoridad')
export class CumplimientoAutoridad {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CumplimientosTjajal, cumplimiento => cumplimiento.cumplimientoAutoridades)
  @JoinColumn({ name: 'cumplimientoId' })
  cumplimiento: CumplimientosTjajal;

  @ManyToOne(() => Autoridad, autoridad => autoridad.cumplimientoAutoridades)
  @JoinColumn({ name: 'autoridadId' })
  autoridad: Autoridad;
}