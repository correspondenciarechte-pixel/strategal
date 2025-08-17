import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { OneToMany } from 'typeorm';
import { CumplimientoAutoridad } from './cumplimiento-autoridad.entity';
import { SolicitudPnt } from './solicitudes-pnt.entity';
import { PromocionTjajal } from './promociones-tjajal.entity';
import { Setj } from './setj.entity';
import { AmparoCumpl } from './amparos-cumpl.entity';

@Entity('CumplimientosTjajal')
export class CumplimientosTjajal {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.cumplimientosTjajal)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'varchar', nullable: true })
  sala: string;

  @Column({ type: 'varchar', nullable: true })
  estadoCumplimiento: string;

  @Column({ type: 'varchar', nullable: true })
  colorEstado: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({ type: 'boolean', default: false })
  isRequiereAclaracion: boolean;

  @Column({ type: 'boolean', default: false })
  isCausaIncumplimientoSiif: boolean;

  @Column({ type: 'date', nullable: true })
  fechaRegistro: Date;

  @Column({ type: 'date', nullable: true })
  fechaUltimaRevision: Date;

  @OneToMany(() => CumplimientoAutoridad, ca => ca.cumplimiento)
  cumplimientoAutoridades: CumplimientoAutoridad[];

  @OneToMany(() => SolicitudPnt, solicitud => solicitud.cumplimiento)
  solicitudesPnt: SolicitudPnt[];

  @OneToMany(() => PromocionTjajal, promocion => promocion.cumplimiento)
  promocionesTjajal: PromocionTjajal[];

  @OneToMany(() => Setj, setj => setj.cumplimiento)
  setj: Setj[];

  @OneToMany(() => AmparoCumpl, amparo => amparo.cumplimiento)
  amparosCumpl: AmparoCumpl[];
}