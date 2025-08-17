import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { Modulo } from './enums/module.enum';
import { Cliente } from './clientes.entity';
import { Abogado } from './abogados.entity';
import { ExpedienteEtapa } from './expedientes-etapas.entity';
import { Promocion } from './promociones.entity';
import { Recurso } from './recursos.entity';
import { Suspension } from './suspensiones.entity';
import { Documento } from './documentos.entity';
import { Tarea } from './tareas.entity';
import { TerminoLegal } from './terminos-legales.entity';
import { Alerta } from './alertas.entity';
import { Comunicacion } from './comunicaciones.entity';
import { CumplimientosTjajal } from './cumplimientos-tjajal.entity';
import { ExpedienteImpi } from './expedientes-impi.entity';
import { ControlCorporativo } from './control-corporativo.entity';

@Entity('Expedientes')
@Index(['modulo', 'numeroExpediente'])
@Index(['abogado'])
@Index(['fechaUltimaActualizacion'])
export class Expediente {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: Modulo })
  modulo: Modulo;

  @ManyToOne(() => Cliente, cliente => cliente.expedientes)
  @JoinColumn({ name: 'clienteId' })
  cliente: Cliente;

  @ManyToOne(() => Abogado, abogado => abogado.expedientes)
  @JoinColumn({ name: 'abogadoId' })
  abogado: Abogado;

  @Column({ type: 'varchar' })
  numeroExpediente: string;

  @Column({ type: 'varchar', nullable: true })
  salaJuzgado: string;

  @Column({ type: 'varchar', nullable: true })
  ubicacion: string;

  @Column({ type: 'varchar', nullable: true })
  etapaActual: string;

  @Column({ type: 'varchar', nullable: true })
  estadoExpediente: string;

  @Column({ type: 'varchar', nullable: true })
  colorEstado: string;

  @Column({ type: 'date', nullable: true })
  fechaPresentacion: Date;

  @Column({ type: 'date', nullable: true })
  fechaUltimaActualizacion: Date;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => ExpedienteEtapa, etapa => etapa.expediente)
  etapas: ExpedienteEtapa[];

  @OneToMany(() => Promocion, promocion => promocion.expediente)
  promociones: Promocion[];

  @OneToMany(() => Recurso, recurso => recurso.expediente)
  recursos: Recurso[];

  @OneToMany(() => Suspension, suspension => suspension.expediente)
  suspensiones: Suspension[];

  @OneToMany(() => Documento, documento => documento.expediente)
  documentos: Documento[];

  @OneToMany(() => Tarea, tarea => tarea.expediente)
  tareas: Tarea[];

  @OneToMany(() => TerminoLegal, termino => termino.expediente)
  terminosLegales: TerminoLegal[];

  @OneToMany(() => Alerta, alerta => alerta.expediente)
  alertas: Alerta[];

  @OneToMany(() => Comunicacion, comunicacion => comunicacion.expediente)
  comunicaciones: Comunicacion[];

  @OneToMany(() => CumplimientosTjajal, cumplimiento => cumplimiento.expediente)
  cumplimientosTjajal: CumplimientosTjajal[];

  @OneToMany(() => ExpedienteImpi, expImpi => expImpi.expediente)
  expedientesImpi: ExpedienteImpi[];

  @OneToMany(() => ControlCorporativo, controlCorp => controlCorp.expediente)
  controlesCorporativos: ControlCorporativo[];
}