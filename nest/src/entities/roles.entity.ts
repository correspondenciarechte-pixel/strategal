import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Abogado } from './abogados.entity';

@Entity('Roles')
export class Rol {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  nombre: string;

  @Column({ type: 'int' })
  nivelAcceso: number;

  @Column({ type: 'boolean', default: true })
  isActivo: boolean;

  @OneToMany(() => Abogado, abogado => abogado.rol)
  abogados: Abogado[];
}