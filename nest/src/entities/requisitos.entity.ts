import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { Propuesta } from './propuestas.entity';

@Entity('Requisitos')
export class Requisito {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => Propuesta, propuesta => propuesta.requisito)
  @JoinColumn({ name: 'propuestaId' })
  propuesta: Propuesta;

  @Column({ type: 'boolean', default: false })
  hasInteresJuridico: boolean;

  @Column({ type: 'boolean', default: false })
  hasExistenciaActo: boolean;

  @Column({ type: 'boolean', default: false })
  hasConstanciaNotificacion: boolean;

  @Column({ type: 'boolean', default: false })
  hasSolicitudTransparencia: boolean;

  @Column({ type: 'boolean', default: false })
  hasReciboPago: boolean;

  @Column({ type: 'text', nullable: true })
  otrasPruebas: string;

  @Column({ type: 'boolean', default: false })
  isRecibidoCompleto: boolean;

  @Column({ type: 'boolean', default: false })
  hasArchivosSubidos: boolean;

  @Column({ type: 'date', nullable: true })
  fechaRecepcion: Date;
}