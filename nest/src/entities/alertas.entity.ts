import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Abogado } from './abogados.entity';

@Entity('Alertas')
export class Alerta {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.alertas)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'text', nullable: true })
  motivo: string;

  @Column({ type: 'date', nullable: true })
  fechaGeneracion: Date;

  @Column({ type: 'date', nullable: true })
  fechaVencimiento: Date;

  @Column({ type: 'varchar', nullable: true })
  canal: string;

  @Column({ type: 'boolean', default: false })
  isAtendida: boolean;

  @ManyToOne(() => Abogado, abogado => abogado.alertas)
  @JoinColumn({ name: 'atendidaPor' })
  atendidaPor: Abogado;

  @CreateDateColumn()
  atendidaEn: Date;
}