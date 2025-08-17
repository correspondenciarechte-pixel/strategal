import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn } from "typeorm"
import { Rol } from './roles.entity';
import { Expediente } from './expedientes.entity';
import { ExpedienteImpi } from './expedientes-impi.entity';
import { Tarea } from './tareas.entity';
import { Alerta } from './alertas.entity';
import { Comunicacion } from './comunicaciones.entity';
import { ControlCorporativo } from './control-corporativo.entity';
import { ExpedienteEtapa } from './expedientes-etapas.entity';

@Entity('Abogados')
export class Abogado {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  nombre: string;

  @ManyToOne(() => Rol, rol => rol.abogados)
  @JoinColumn({ name: 'rolId' })
  rol: Rol;

  @Column({ type: 'varchar', unique: true })
  correo: string;

  @Column({ type: 'varchar', nullable: true })
  colorHex: string;

  @Column({ type: 'boolean', default: true })
  isActivo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Expediente, expediente => expediente.abogado)
  expedientes: Expediente[];

  @OneToMany(() => ExpedienteImpi, expedienteImpi => expedienteImpi.abogado)
  expedientesImpi: ExpedienteImpi[];

  @OneToMany(() => Tarea, tarea => tarea.asignadoA)
  tareas: Tarea[];

  @OneToMany(() => Alerta, alerta => alerta.atendidaPor)
  alertas: Alerta[];

  @OneToMany(() => Comunicacion, comunicacion => comunicacion.abogado)
  comunicaciones: Comunicacion[];
  
  @OneToMany(() => ControlCorporativo, controlCorporativo => controlCorporativo.abogado)
  controlesCorporativos: ControlCorporativo[];

  @OneToMany(() => ExpedienteEtapa, etapa => etapa.createdBy)
  etapasCreadas: ExpedienteEtapa[];
}