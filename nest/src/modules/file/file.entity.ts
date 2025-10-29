import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToOne, JoinColumn, CreateDateColumn, ManyToMany } from 'typeorm';
import { Document } from '../document/document.entity';
import { User } from '../users/users.entity';

@Entity('Files')
export class File {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => Document, document => document.file)
  @JoinColumn({ name: 'documentId' })
  document: Document;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar', nullable: true })
  mime: string;

  @Column({ type: 'varchar' })
  url: string;

  @Column({ type: 'varchar', nullable: true })
  originalFileName: string;

  @Column({ type: 'bigint', nullable: true })
  weightBytes: number;

  @Column({ type: 'varchar', nullable: true })
  tags: string;

  @CreateDateColumn()
  createdAt: Date;

}