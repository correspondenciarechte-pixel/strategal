import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appeal } from './appeal.entity';
import { log } from 'console';

@Injectable()
export class AppealsService {
  constructor(
    @InjectRepository(Appeal)
    private appealsRepository: Repository<Appeal>,
  ) {}

  async create(data: Partial<Appeal>): Promise<Appeal> {
    const newAppeal = this.appealsRepository.create(data);
    return this.appealsRepository.save(newAppeal);
  }

  async findAll(): Promise<Appeal[]> {
    return this.appealsRepository.find({ relations: ['caseFile', 'documents'] });
  }

  async findOne(id: number): Promise<Appeal> {
    const appeal = await this.appealsRepository.findOne({ where: { id }, relations: ['caseFile', 'documents'] });
    if (!appeal) {
      throw new NotFoundException(`Appeal with ID ${id} not found`);
    }
    return appeal;
  }

  async update(id: number, data: Partial<Appeal>): Promise<Appeal> {
    const appeal = await this.findOne(id);
    this.appealsRepository.merge(appeal, data);
    return this.appealsRepository.save(appeal);
  }

  async remove(id: number): Promise<void> {
    const result = await this.appealsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Appeal with ID ${id} not found`);
    }
  }
}