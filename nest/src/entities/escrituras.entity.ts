import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ControlCorporativo } from './control-corporativo.entity';

@Entity('Escrituras')
export class Escritura {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ControlCorporativo, control => control.escrituras)
  @JoinColumn({ name: 'controlId' })
  control: ControlCorporativo;

  @Column({ type: 'boolean', default: false })
  isNotariaEnvioProyecto: boolean;

  @Column({ type: 'boolean', default: false })
  isProyectoRevisado: boolean;

  @Column({ type: 'boolean', default: false })
  isCambiosAceptados: boolean;

  @Column({ type: 'boolean', default: false })
  isProyectoFinalEntregado: boolean;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({ type: 'date', nullable: true })
  fechaEnvioCliente: Date;

  @Column({ type: 'date', nullable: true })
  fechaAceptacionCliente: Date;
}