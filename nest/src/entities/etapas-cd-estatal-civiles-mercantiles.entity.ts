import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { CdEstatalCivilesMercantiles } from './cd-estatal-civiles-mercantiles.entity';
import { Abogado } from './abogados.entity';

@Entity('EtapasCdEstatalCivilesMercantiles')
export class EtapaCdEstatalCivilesMercantiles {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CdEstatalCivilesMercantiles, cdEstatal => cdEstatal.etapas)
  @JoinColumn({ name: 'cdEstatalId' })
  cdEstatal: CdEstatalCivilesMercantiles;

  @Column({ type: 'varchar', nullable: true })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'date', nullable: true })
  fecha_inicio: Date;

  @Column({ type: 'date', nullable: true })
  fecha_fin: Date;

  @Column({ type: 'varchar', nullable: true })
  estatus: string;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @ManyToOne(() => Abogado)
  @JoinColumn({ name: 'createdBy' })
  createdBy: Abogado;

  @CreateDateColumn()
  createdAt: Date;
}