import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StateCtFamilyLawsuit } from './state-ct-family-lawsuit.entity';

@Injectable()
export class StateCtFamilyLawsuitsService {
  constructor(
    @InjectRepository(StateCtFamilyLawsuit)
    private StateCtFamilyLawsuitsRepository: Repository<StateCtFamilyLawsuit>,
  ) {}

  async create(data: Partial<StateCtFamilyLawsuit>): Promise<StateCtFamilyLawsuit> {
    const newRecord = this.StateCtFamilyLawsuitsRepository.create(data);
    return this.StateCtFamilyLawsuitsRepository.save(newRecord);
  }

  async findAll(): Promise<StateCtFamilyLawsuit[]> {
    return this.StateCtFamilyLawsuitsRepository.find({ relations: ['caseFile', 'stages'] });
  }

  async findOne(id: number): Promise<StateCtFamilyLawsuit> {
    const record = await this.StateCtFamilyLawsuitsRepository.findOne({ where: { id }, relations: ['caseFile', 'stages'] });
    if (!record) {
      throw new NotFoundException(`StateCtFamilyLawsuit with ID ${id} not found`);
    }
    return record;
  }

  async update(id: number, data: Partial<StateCtFamilyLawsuit>): Promise<StateCtFamilyLawsuit> {
    const record = await this.findOne(id);
    this.StateCtFamilyLawsuitsRepository.merge(record, data);
    return this.StateCtFamilyLawsuitsRepository.save(record);
  }

  async remove(id: number): Promise<void> {
    const result = await this.StateCtFamilyLawsuitsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`StateCtFamilyLawsuit with ID ${id} not found`);
    }
  }
}