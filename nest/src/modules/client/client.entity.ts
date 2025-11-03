import { Entity, PrimaryGeneratedColumn, Column, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { Proposal } from '../proposal/proposal.entity';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';
import { CorporateControl } from '../corporate-control/corporate-control.entity';

@Entity('Clients')
export class Client {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar', unique: true })
  email: string;

  @Column({ type: 'varchar', nullable: true })
  phoneNumber: string;

  @Column({ type: 'varchar', nullable: true })
  address: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'boolean', default: false })
  isRejected: boolean;

  @OneToMany(() => CaseFile, caseFile => caseFile.client)
  caseFiles: CaseFile[];

  @OneToMany(() => Proposal, proposal => proposal.client)
  proposals: Proposal[];

  @OneToMany(() => ImpiCaseFile, impiCaseFile => impiCaseFile.client)
  impiCaseFiles: ImpiCaseFile[];

  @OneToMany(() => CorporateControl, corporateControl => corporateControl.client)
  corporateControls: CorporateControl[];
}