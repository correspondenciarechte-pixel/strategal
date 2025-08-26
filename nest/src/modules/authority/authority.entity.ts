import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { AuthorityCompliance } from '../authority-compliance/authority-compliance.entity';

@Entity('Authorities')
export class Authority {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar', nullable: true })
  type: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @OneToMany(() => AuthorityCompliance, ac => ac.authority)
  authorityCompliances: AuthorityCompliance[];
}