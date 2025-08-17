import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CumplimientosTjajal } from './cumplimientos-tjajal.entity';

@Entity('SolicitudesPnt')
export class SolicitudPnt {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CumplimientosTjajal, cumplimiento => cumplimiento.solicitudesPnt)
  @JoinColumn({ name: 'cumplimientoId' })
  cumplimiento: CumplimientosTjajal;

  @Column({ type: 'varchar', nullable: true })
  tipo: string;

  @Column({ type: 'varchar', nullable: true })
  folio: string;

  @Column({ type: 'varchar', nullable: true })
  estatus: string;

  @Column({ type: 'date', nullable: true })
  fechaLimite: Date;

  @Column({ type: 'varchar', nullable: true })
  cuenta: string;

  @Column({ type: 'varchar', nullable: true })
  solicitante: string;

  @Column({ type: 'varchar', nullable: true })
  expedienteVinculado: string;

  @Column({ type: 'varchar', nullable: true })
  sujetoObligado: string;

  @Column({ type: 'text', nullable: true })
  respuesta: string;

  @Column({ type: 'varchar', nullable: true })
  admisionQueja: string;

  @Column({ type: 'varchar', nullable: true })
  contestacion: string;

  @Column({ type: 'date', nullable: true })
  fechaRespuesta: Date;

  @Column({ type: 'text', nullable: true })
  observaciones: string;
}