import { Entity, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';
import { Authority } from '../authority/authority.entity';

@Entity('AuthorityCompliances')
export class AuthorityCompliance {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => TjajalCompliance, compliance => compliance.authorityCompliances)
  @JoinColumn({ name: 'complianceId' })
  compliance: TjajalCompliance;

  @ManyToOne(() => Authority, authority => authority.authorityCompliances)
  @JoinColumn({ name: 'authorityId' })
  authority: Authority;
}