import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { LawsuitType } from '../../enums/lawsuit-type.enum';
import { StateCtCivilCommercialStage } from '../state-ct-civil-commercial-stage/state-ct-civil-commercial-stage.entity';

@Entity('StateCtCivilCommercials')
export class StateCtCivilCommercial {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'enum', enum: [LawsuitType.CIVIL, LawsuitType.COMMERCIAL, LawsuitType.ORAL_COMMERCIAL, LawsuitType.EXECUTIVE, LawsuitType.OTHER] })
  lawsuitType: LawsuitType;

  @Column({ type: 'varchar', nullable: true })
  classificationHolder: string;

  @Column({ type: 'varchar', nullable: true })
  status: string;

  @Column({ type: 'varchar', nullable: true })
  folderLink: string;

  @CreateDateColumn({ name: 'creation_date' })
  creationDate: Date;

  @OneToMany(() => StateCtCivilCommercialStage, stage => stage.stateCt)
  stages: StateCtCivilCommercialStage[];
}