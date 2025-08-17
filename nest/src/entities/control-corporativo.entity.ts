import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Cliente } from './clientes.entity';
import { Abogado } from './abogados.entity';
import { PagoCorporativo } from './pagos-corporativo.entity';
import { Escritura } from './escrituras.entity';
import { SeguimientoCorporativo } from './seguimientos-corporativo.entity';

@Entity('ControlCorporativo')
export class ControlCorporativo {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.controlesCorporativos)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @ManyToOne(() => Cliente, cliente => cliente.controlesCorporativos)
  @JoinColumn({ name: 'clienteId' })
  cliente: Cliente;

  @ManyToOne(() => Abogado, abogado => abogado.controlesCorporativos)
  @JoinColumn({ name: 'abogadoId' })
  abogado: Abogado;

  @Column({ type: 'boolean', default: false })
  isPropuestaAceptada: boolean;

  @Column({ type: 'date', nullable: true })
  fechaRecepcionRequisitos: Date;

  @Column({ type: 'varchar', nullable: true })
  tipoAsunto: string;

  @Column({ type: 'boolean', default: false })
  isPagoInicialCliente: boolean;

  @Column({ type: 'boolean', default: false })
  isPagoANotaria: boolean;

  @Column({ type: 'date', nullable: true })
  fechaPagoANotaria: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => PagoCorporativo, pago => pago.control)
  pagos: PagoCorporativo[];

  @OneToMany(() => Escritura, escritura => escritura.control)
  escrituras: Escritura[];

  @OneToMany(() => SeguimientoCorporativo, seguimiento => seguimiento.control)
  seguimientos: SeguimientoCorporativo[];
}