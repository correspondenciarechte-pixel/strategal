import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../users/users.entity';
import { CaseFile } from '../case-file/case-file.entity';

@Entity('Communications')
export class Communication {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, user => user.communications)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => CaseFile, caseFile => caseFile.communications)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'datetime' })
  date: Date;

  @Column({ type: 'varchar' })
  medium: string;

  @Column({ type: 'text' })
  message: string;
}