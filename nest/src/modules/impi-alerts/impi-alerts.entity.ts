import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('ImpiAlerts')
export class ImpiAlert {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: true })
  impiCaseFileId: number;

  @Column({ type: 'varchar', nullable: true })
  type: string;

  @Column({ type: 'date', nullable: true })
  alertDate: Date;

  @Column({ type: 'text', nullable: true })
  actionTaken: string;

  @Column({ type: 'boolean', default: false })
  isResolved: boolean;

  @CreateDateColumn()
  createdAt: Date;
}