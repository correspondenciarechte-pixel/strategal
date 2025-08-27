import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StateCtCivilCommercial } from './state-ct-civil-commercial.entity';

@Injectable()
export class StateCtCivilCommercialsService {
  constructor(
    @InjectRepository(StateCtCivilCommercial)
    private StateCtCivilCommercialsRepository: Repository<StateCtCivilCommercial>,
  ) {}

  async create(data: Partial<StateCtCivilCommercial>): Promise<StateCtCivilCommercial> {
    const newRecord = this.StateCtCivilCommercialsRepository.create(data);
    return this.StateCtCivilCommercialsRepository.save(newRecord);
  }

  async findAll(): Promise<StateCtCivilCommercial[]> {
    return this.StateCtCivilCommercialsRepository.find({ relations: ['caseFile', 'stages'] });
  }

  async findOne(id: number): Promise<StateCtCivilCommercial> {
    const record = await this.StateCtCivilCommercialsRepository.findOne({ where: { id }, relations: ['caseFile', 'stages'] });
    if (!record) {
      throw new NotFoundException(`StateCtCivilCommercial with ID ${id} not found`);
    }
    return record;
  }

  async update(id: number, data: Partial<StateCtCivilCommercial>): Promise<StateCtCivilCommercial> {
    const record = await this.findOne(id);
    this.StateCtCivilCommercialsRepository.merge(record, data);
    return this.StateCtCivilCommercialsRepository.save(record);
  }

  async remove(id: number): Promise<void> {
    const result = await this.StateCtCivilCommercialsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`StateCtCivilCommercial with ID ${id} not found`);
    }
  }
}