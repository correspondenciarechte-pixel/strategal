import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Documento } from './documentos.entity';

@Entity('Archivos')
export class Archivo {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Documento, documento => documento.archivos)
  @JoinColumn({ name: 'documentoId' })
  documento: Documento;

  @Column({ type: 'varchar' })
  nombre: string;

  @Column({ type: 'varchar', nullable: true })
  mime: string;

  @Column({ type: 'varchar' })
  url: string;

  @Column({ type: 'bigint', nullable: true })
  pesoBytes: number;

  @Column({ type: 'varchar', nullable: true })
  tags: string;

  @CreateDateColumn()
  createdAt: Date;
}