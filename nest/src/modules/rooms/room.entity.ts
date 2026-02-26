import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';
import { Subject } from '../subject/subject.entity';
import { CaseFile } from '../case-file/case-file.entity';

@Entity('Rooms')
export class Room {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  subjectId: number;

  @ManyToOne(() => Subject, subject => subject.rooms)
  @JoinColumn({ name: 'subjectId' })
  subject: Subject;

  @Column({ type: 'varchar' })
  roomName: string;

  @Column({ type: 'int' })
  roomNumber: number;

  @OneToMany(() => CaseFile, caseFile => caseFile.room)
  caseFiles: CaseFile[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}