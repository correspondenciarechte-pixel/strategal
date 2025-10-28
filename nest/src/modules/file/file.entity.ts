import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, ManyToMany } from 'typeorm';
import { Document } from '../document/document.entity';
import { User } from '../users/users.entity';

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
  originalFileName: string;

  @Column({ type: 'int', default: 1 })
  version: number;

  @Column({ type: 'varchar', nullable: true })
  mime: string;

  @Column({ type: 'varchar' })
  url: string;

  @Column({ type: 'bigint', nullable: true })
  weightBytes: number;

  @Column({ type: 'varchar', nullable: true })
  tags: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'uploadedBy' })
  uploadedBy: User;

  @CreateDateColumn()
  createdAt: Date;

}