import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
import { Modulo } from './enums/module.enum';

@Entity('ReglasModulo')
export class ReglaModulo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: Modulo })
  modulo: Modulo;

  @Column({ type: 'varchar' })
  clave: string;

  @Column({ type: 'int', nullable: true })
  valorInt: number;

  @Column({ type: 'varchar', nullable: true })
  valorText: string;

  @Column({ type: 'boolean', default: true })
  isActivo: boolean;

  @CreateDateColumn()
  createdAt: Date;
}