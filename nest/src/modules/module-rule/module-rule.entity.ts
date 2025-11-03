import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
import { Module } from '../../enums/module.enum';

@Entity('ModuleRules')
export class ModuleRule {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: Module })
  module: Module;

  @Column({ type: 'varchar' })
  key: string;

  @Column({ type: 'int', nullable: true })
  intValue: number;

  @Column({ type: 'varchar', nullable: true })
  textValue: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;
}