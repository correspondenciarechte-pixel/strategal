import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn } from 'typeorm';
import { CaseFile } from '../case-file/case-file.entity';
import { Promotion } from '../promotion/promotion.entity';
import { Appeal } from '../appeal/appeal.entity';
import { Suspension } from '../suspension/suspension.entity';
import { CaseFileStage } from '../case-file-stage/case-file-stage.entity';
import { File } from '../file/file.entity';
import { Task } from '../task/task.entity';

@Entity('Documents')
export class Document {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => CaseFile, caseFile => caseFile.documents, { nullable: true })
  @JoinColumn({ name: 'caseFileId' })
  caseFile: CaseFile;

  @ManyToOne(() => Promotion, promotion => promotion.documents, { nullable: true })
  @JoinColumn({ name: 'promotionId' })
  promotion: Promotion;

  @ManyToOne(() => Appeal, appeal => appeal.documents, { nullable: true })
  @JoinColumn({ name: 'appealId' })
  appeal: Appeal;

  @ManyToOne(() => Suspension, suspension => suspension.documents, { nullable: true })
  @JoinColumn({ name: 'suspensionId' })
  suspension: Suspension;

  @ManyToOne(() => CaseFileStage, stage => stage.documents, { nullable: true })
  @JoinColumn({ name: 'stageId' })
  stage: CaseFileStage;

  @Column({ type: 'varchar' })
  type: string;

  @Column({ type: 'varchar', nullable: true })
  category: string;

  @Column({ type: 'varchar', nullable: true })
  folderLink: string;

  @Column({ type: 'boolean', default: false })
  isDelivered: boolean;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => File, file => file.document)
  files: File[];

  @ManyToOne(() => Task, task => task.documents)
  @JoinColumn({ name: 'taskId' })
  task: Task;
}