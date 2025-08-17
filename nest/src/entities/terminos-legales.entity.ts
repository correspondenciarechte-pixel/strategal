import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Expediente } from './expedientes.entity';

@Entity('TerminosLegales')
@Index(['expediente', 'fechaLimite'])
export class TerminoLegal {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.terminosLegales)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'varchar', nullable: true })
  origen: string;

  @Column({ type: 'date', nullable: true })
  fechaInicio: Date;

  @Column({ type: 'date', nullable: true })
  fechaLimite: Date;

  @Column({ type: 'boolean', default: false })
  isCumplido: boolean;

  @Column({ type: 'date', nullable: true })
  cumplidoEn: Date;

  @Column({ type: 'text', nullable: true })
  notas: string;
}