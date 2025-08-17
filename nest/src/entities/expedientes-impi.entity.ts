import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Cliente } from './clientes.entity';
import { Abogado } from './abogados.entity';
import { OneToMany } from 'typeorm';
import { EtapaImpi } from './etapas-impi.entity';
import { TicketImpi } from './tickets-impi.entity';
import { AlertaImpi } from './alertas-impi.entity';
import { DeclaracionUso } from './declaracion-uso.entity';
import { RenovacionMarca } from './renovaciones-marca.entity';

@Entity('ExpedientesImpi')
export class ExpedienteImpi {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.expedientesImpi)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @ManyToOne(() => Cliente, cliente => cliente.expedientesImpi)
  @JoinColumn({ name: 'clienteId' })
  cliente: Cliente;

  @ManyToOne(() => Abogado, abogado => abogado.expedientesImpi)
  @JoinColumn({ name: 'abogadoId' })
  abogado: Abogado;

  @Column({ type: 'boolean', default: false })
  isPropuestaAceptada: boolean;

  @Column({ type: 'boolean', default: false })
  isChecklistCompleto: boolean;

  @Column({ type: 'boolean', default: false })
  isCsfRecibido: boolean;

  @Column({ type: 'boolean', default: false })
  isAnticipoRecibido: boolean;

  @Column({ type: 'boolean', default: false })
  isPreregistroRealizado: boolean;

  @Column({ type: 'boolean', default: false })
  isVoboAprobado: boolean;

  @Column({ type: 'boolean', default: false })
  isRegistroPresentado: boolean;

  @Column({ type: 'boolean', default: false })
  isAcuseGuardado: boolean;

  @Column({ type: 'varchar', nullable: true })
  estadoAdmin: string;

  @Column({ type: 'boolean', default: false })
  isEnMonitoreoUso: boolean;

  @Column({ type: 'boolean', default: false })
  isEnRenovacion: boolean;

  @ManyToOne(() => Expediente, { nullable: true })
  @JoinColumn({ name: 'expedienteRelTfjaId' })
  expedienteRelTfja: Expediente;

  @Column({ type: 'date', nullable: true })
  fechaInicio: Date;

  @Column({ type: 'date', nullable: true })
  fechaRegistro: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => EtapaImpi, etapa => etapa.expedienteImpi)
  etapasImpi: EtapaImpi[];

  @OneToMany(() => TicketImpi, ticket => ticket.expedienteImpi)
  ticketsImpi: TicketImpi[];

  @OneToMany(() => AlertaImpi, alerta => alerta.expedienteImpi)
  alertasImpi: AlertaImpi[];

  @OneToMany(() => DeclaracionUso, declaracion => declaracion.expedienteImpi)
  declaracionesUso: DeclaracionUso[];

  @OneToMany(() => RenovacionMarca, renovacion => renovacion.expedienteImpi)
  renovacionesMarca: RenovacionMarca[];
}