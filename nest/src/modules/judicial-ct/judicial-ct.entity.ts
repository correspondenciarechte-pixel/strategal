import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { LawsuitType } from '../../enums/lawsuit-type.enum';
import { JudicialCtStage } from '../judicial-ct-stage/judicial-ct-stage.entity';

@Entity('JudicialCts')
export class JudicialCt {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'enum', enum: [LawsuitType.INDIRECT_AMPARE, LawsuitType.DIRECT_AMPARE] })
  lawsuitType: LawsuitType;

  @Column({ type: 'text', nullable: true })
  originLawsuit: string;

  @Column({ type: 'varchar', nullable: true })
  classificationHolder: string;

  @Column({ type: 'varchar', nullable: true })
  status: string;

  @Column({ type: 'varchar', nullable: true })
  folderLink: string;

  @CreateDateColumn({ name: 'creation_date' })
  creationDate: Date;

  @OneToMany(() => JudicialCtStage, stage => stage.JudicialCt)
  stages: JudicialCtStage[];
}