import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, Index } from 'typeorm';
import { Expediente } from './expedientes.entity';
import { Documento } from './documentos.entity';

@Entity('Promociones')
@Index(['expediente', 'estado'])
export class Promocion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Expediente, expediente => expediente.promociones)
  @JoinColumn({ name: 'expedienteId' })
  expediente: Expediente;

  @Column({ type: 'varchar' })
  tipo: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'date', nullable: true })
  fechaPresentacion: Date;

  @Column({ type: 'varchar', nullable: true })
  estado: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Documento, documento => documento.promocion)
  documentos: Documento[];
}