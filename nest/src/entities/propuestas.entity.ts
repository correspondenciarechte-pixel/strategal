import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToOne, JoinColumn } from 'typeorm';
import { Cliente } from './clientes.entity';
import { Requisito } from './requisitos.entity';

@Entity('Propuestas')
export class Propuesta {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Cliente, cliente => cliente.propuestas)
  @JoinColumn({ name: 'clienteId' })
  cliente: Cliente;

  @Column({ type: 'date', nullable: true })
  fechaEnvio: Date;

  @Column({ type: 'boolean', default: false })
  isAceptada: boolean;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  monto: number;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @OneToOne(() => Requisito, requisito => requisito.propuesta)
  requisito: Requisito;
}