import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Notaria } from './notarias.entity';
import { ActoNotarial } from './actos-notariales.entity';

@Entity('PlazosNotariales')
export class PlazoNotarial {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Notaria, notaria => notaria.plazosNotariales)
  @JoinColumn({ name: 'notariaId' })
  notaria: Notaria;

  @ManyToOne(() => ActoNotarial, acto => acto.plazosNotariales)
  @JoinColumn({ name: 'actoId' })
  acto: ActoNotarial;

  @Column({ type: 'int', nullable: true })
  plazoCopiaCertificadaDias: number;

  @Column({ type: 'int', nullable: true })
  plazoTestimonioDias: number;

  @Column({ type: 'text', nullable: true })
  notas: string;
}