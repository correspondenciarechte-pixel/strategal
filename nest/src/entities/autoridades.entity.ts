import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { CumplimientoAutoridad } from './cumplimiento-autoridad.entity';

@Entity('Autoridades')
export class Autoridad {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  nombre: string;

  @Column({ type: 'varchar', nullable: true })
  tipo: string;

  @Column({ type: 'boolean', default: true })
  isActivo: boolean;

  @OneToMany(() => CumplimientoAutoridad, ca => ca.autoridad)
  cumplimientoAutoridades: CumplimientoAutoridad[];
}