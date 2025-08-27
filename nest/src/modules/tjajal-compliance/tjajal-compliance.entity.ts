import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, OneToMany } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { AuthorityCompliance } from '../authority-compliance/authority-compliance.entity';
import { PntRequest } from '../pnt-request/pnt-request.entity';
import { TjajalPromotion } from '../tjajal-promotion/tjajal-promotion.entity';
import { Setj } from '../setj/setj.entity';
import { AmparoCompliance } from '../amparo-compliance/amparo-compliance.entity';

@Entity('TjajalCompliances')
export class TjajalCompliance {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.tjajalCompliances)
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @Column({ type: 'varchar', nullable: true })
  courtroom: string;

  @Column({ type: 'varchar', nullable: true })
  complianceStatus: string;

  @Column({ type: 'varchar', nullable: true })
  statusColor: string;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @Column({ type: 'boolean', default: false })
  isClarificationRequired: boolean;

  @Column({ type: 'boolean', default: false })
  isSiifNonComplianceReason: boolean;

  @Column({ type: 'date', nullable: true })
  registrationDate: Date;

  @Column({ type: 'date', nullable: true })
  lastReviewDate: Date;

  @OneToMany(() => AuthorityCompliance, ac => ac.compliance)
  authorityCompliances: AuthorityCompliance[];

  @OneToMany(() => PntRequest, request => request.compliance)
  pntRequests: PntRequest[];

  @OneToMany(() => TjajalPromotion, promotion => promotion.compliance)
  tjajalPromotions: TjajalPromotion[];

  @OneToMany(() => Setj, setj => setj.compliance)
  setj: Setj[];

  @OneToMany(() => AmparoCompliance, amparo => amparo.compliance)
  amparoCompliances: AmparoCompliance[];
}