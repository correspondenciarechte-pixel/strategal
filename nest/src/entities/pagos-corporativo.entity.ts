import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ControlCorporativo } from './control-corporativo.entity';

@Entity('PagosCorporativo')
export class PagoCorporativo {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ControlCorporativo, control => control.pagos)
  @JoinColumn({ name: 'controlId' })
  control: ControlCorporativo;

  @Column({ type: 'varchar', nullable: true })
  tipoPago: string;

  @Column({ type: 'date', nullable: true })
  fechaPago: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  monto: number;

  @Column({ type: 'varchar', nullable: true })
  destino: string;
}