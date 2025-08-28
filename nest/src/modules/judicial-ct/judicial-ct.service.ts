import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JudicialCt } from './judicial-ct.entity';

@Injectable()
export class JudicialCtsService {
  constructor(
    @InjectRepository(JudicialCt)
    private JudicialCtsRepository: Repository<JudicialCt>,
  ) {}

  async create(data: Partial<JudicialCt>): Promise<JudicialCt> {
    const newRecord = this.JudicialCtsRepository.create(data);
    return this.JudicialCtsRepository.save(newRecord);
  }

  async findAll(): Promise<JudicialCt[]> {
    return this.JudicialCtsRepository.find({ relations: ['caseFile', 'stages'] });
  }

  async findOne(id: number): Promise<JudicialCt> {
    const record = await this.JudicialCtsRepository.findOne({ where: { id }, relations: ['caseFile', 'stages'] });
    if (!record) {
      throw new NotFoundException(`JudicialCt with ID ${id} not found`);
    }
    return record;
  }

  async update(id: number, data: Partial<JudicialCt>): Promise<JudicialCt> {
    const record = await this.findOne(id);
    this.JudicialCtsRepository.merge(record, data);
    return this.JudicialCtsRepository.save(record);
  }

  async remove(id: number): Promise<void> {
    const result = await this.JudicialCtsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`JudicialCt with ID ${id} not found`);
    }
  }
}