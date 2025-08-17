import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { PlazoNotarial } from './plazos-notariales.entity';

@Entity('ActosNotariales')
export class ActoNotarial {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  nombre: string;

  @OneToMany(() => PlazoNotarial, plazo => plazo.acto)
  plazosNotariales: PlazoNotarial[];
}