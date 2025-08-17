import { Entity, PrimaryGeneratedColumn, Column, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Propuesta } from './propuestas.entity';
import { ExpedienteImpi } from './expedientes-impi.entity';
import { ControlCorporativo } from './control-corporativo.entity';

@Entity('Clientes')
export class Cliente {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  nombre: string;

  @Column({ type: 'varchar', unique: true })
  correo: string;

  @Column({ type: 'varchar', nullable: true })
  telefono: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'boolean', default: false })
  isRechazados: boolean;

  @OneToMany(() => Expediente, expediente => expediente.cliente)
  expedientes: Expediente[];

  @OneToMany(() => Propuesta, propuesta => propuesta.cliente)
  propuestas: Propuesta[];

  @OneToMany(() => ExpedienteImpi, expedienteImpi => expedienteImpi.cliente)
  expedientesImpi: ExpedienteImpi[];

  @OneToMany(() => ControlCorporativo, controlCorporativo => controlCorporativo.cliente)
  controlesCorporativos: ControlCorporativo[];
}