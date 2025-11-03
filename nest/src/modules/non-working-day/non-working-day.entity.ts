import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Authority } from '../authority/authority.entity';

@Entity('non_working_days')
export class NonWorkingDay {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string;

  @Column()
  authorityId: number;

  @ManyToOne(() => Authority, authority => authority.nonWorkingDays, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'authorityId' })
  authority: Authority;
}