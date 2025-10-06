import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { Authority } from '../authority/authority.entity';

@Entity('Subjects')
export class Subject {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  name: string;

  @OneToMany(() => CaseFile, caseFile => caseFile.subject)
  caseFiles: CaseFile[];

  @OneToMany(() => Authority, authority => authority.subject)
  authorities: Authority[];
}
