import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { LawsuitType } from '../../enums/lawsuit-type.enum';
import { StateCtStage } from '../state-ct-stage/state-ct-stage.entity';

@Entity('StateCtFamilyLawsuits')
export class StateCtFamilyLawsuit {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'enum', enum: [LawsuitType.SUCCESSOR, LawsuitType.MUTUAL_DIVORCE, LawsuitType.OTHER] })
  lawsuitType: LawsuitType;

  @Column({ type: 'varchar', nullable: true })
  classificationHolder: string;

  @Column({ type: 'varchar', nullable: true })
  status: string;

  @Column({ type: 'varchar', nullable: true })
  folderLink: string;

  @CreateDateColumn({ name: 'creation_date' })
  creationDate: Date;

  @OneToMany(() => StateCtStage, stage => stage.StateCt)
  stages: StateCtStage[];
}