import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CumplimientosTjajal } from './cumplimientos-tjajal.entity';

@Entity('AmparosCumpl')
export class AmparoCumpl {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CumplimientosTjajal, cumplimiento => cumplimiento.amparosCumpl)
  @JoinColumn({ name: 'cumplimientoId' })
  cumplimiento: CumplimientosTjajal;

  @Column({ type: 'date', nullable: true })
  fechaRegistro: Date;

  @Column({ type: 'boolean', default: false })
  isExpedienteVinculado: boolean;

  @Column({ type: 'text', nullable: true })
  autoridades: string;

  @Column({ type: 'boolean', default: false })
  isVinculacionSetj: boolean;

  @Column({ type: 'text', nullable: true })
  observaciones: string;
}
