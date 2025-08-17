import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { PlazoNotarial } from './plazos-notariales.entity';

@Entity('Notarias')
export class Notaria {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  nombre: string;

  @Column({ type: 'varchar', nullable: true })
  contacto: string;

  @Column({ type: 'boolean', default: true })
  isActivo: boolean;

  @OneToMany(() => PlazoNotarial, plazo => plazo.notaria)
  plazosNotariales: PlazoNotarial[];
}