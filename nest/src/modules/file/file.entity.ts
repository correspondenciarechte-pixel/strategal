import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Document } from '../document/document.entity';

@Entity('Files')
export class File {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Document, document => document.files)
  @JoinColumn({ name: 'documentId' })
  document: Document;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar', nullable: true })
  mime: string;

  @Column({ type: 'varchar' })
  url: string;

  @Column({ type: 'bigint', nullable: true })
  weightBytes: number;

  @Column({ type: 'varchar', nullable: true })
  tags: string;

  @CreateDateColumn()
  createdAt: Date;



  @Column({ nullable: true })
  titulo: string;

  @Column({ nullable: true })
  descripcion: string;

  @Column({ nullable: true })
  cliente: string;

  @Column({ nullable: true })
  materia: string;

  @Column({ nullable: true, type: 'date' })
  fechaVencimiento: string;

  @Column({ nullable: true })
  prioridad: string;


}