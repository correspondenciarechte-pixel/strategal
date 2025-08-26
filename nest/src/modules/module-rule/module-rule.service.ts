import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ModuleRule } from './module-rule.entity';

@Injectable()
export class ModuleRulesService {
  constructor(
    @InjectRepository(ModuleRule)
    private moduleRulesRepository: Repository<ModuleRule>,
  ) {}

  async create(data: Partial<ModuleRule>): Promise<ModuleRule> {
    const newRule = this.moduleRulesRepository.create(data);
    return this.moduleRulesRepository.save(newRule);
  }

  async findAll(): Promise<ModuleRule[]> {
    return this.moduleRulesRepository.find();
  }

  async findOne(id: number): Promise<ModuleRule> {
    const rule = await this.moduleRulesRepository.findOne({ where: { id } });
    if (!rule) {
      throw new NotFoundException(`ModuleRule with ID ${id} not found`);
    }
    return rule;
  }

  async update(id: number, data: Partial<ModuleRule>): Promise<ModuleRule> {
    const rule = await this.findOne(id);
    this.moduleRulesRepository.merge(rule, data);
    return this.moduleRulesRepository.save(rule);
  }

  async remove(id: number): Promise<void> {
    const result = await this.moduleRulesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`ModuleRule with ID ${id} not found`);
    }
  }
}