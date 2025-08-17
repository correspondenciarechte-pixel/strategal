import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ControlCorporativo } from './control-corporativo.entity';

@Entity('SeguimientosCorporativo')
export class SeguimientoCorporativo {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ControlCorporativo, control => control.seguimientos)
  @JoinColumn({ name: 'controlId' })
  control: ControlCorporativo;

  @Column({ type: 'varchar', nullable: true })
  acto: string;

  @Column({ type: 'text', nullable: true })
  requisitos: string;

  @Column({ type: 'boolean', default: false })
  isEnviadoAFedatario: boolean;

  @Column({ type: 'boolean', default: false })
  isProyectoFinal: boolean;

  @Column({ type: 'date', nullable: true })
  firma: Date;

  @Column({ type: 'boolean', default: false })
  isCambiosAplicados: boolean;

  @Column({ type: 'boolean', default: false })
  isCopiaCertificada: boolean;

  @Column({ type: 'boolean', default: false })
  isAcuse: boolean;

  @Column({ type: 'boolean', default: false })
  isTestimonio: boolean;

  @Column({ type: 'boolean', default: false })
  isRevisionBoleta: boolean;

  @Column({ type: 'varchar', nullable: true })
  cps: string;

  @Column({ type: 'varchar', nullable: true })
  factura: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({ type: 'date', nullable: true })
  proximoSeguimiento: Date;
}