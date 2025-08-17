import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { ExpedienteImpi } from './expedientes-impi.entity';

@Entity('AlertasImpi')
export class AlertaImpi {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ExpedienteImpi, expImpi => expImpi.alertasImpi)
  @JoinColumn({ name: 'expedienteImpiId' })
  expedienteImpi: ExpedienteImpi;

  @Column({ type: 'varchar', nullable: true })
  tipo: string;

  @Column({ type: 'date', nullable: true })
  fechaAlerta: Date;

  @Column({ type: 'text', nullable: true })
  accionTomada: string;

  @Column({ type: 'boolean', default: false })
  isResuelta: boolean;

  @CreateDateColumn()
  createdAt: Date;
}