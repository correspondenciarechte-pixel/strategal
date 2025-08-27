import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TjajalCompliance } from './tjajal-compliance.entity';

@Injectable()
export class TjajalCompliancesService {
  constructor(
    @InjectRepository(TjajalCompliance)
    private tjajalCompliancesRepository: Repository<TjajalCompliance>,
  ) {}

  async create(data: Partial<TjajalCompliance>): Promise<TjajalCompliance> {
    const newCompliance = this.tjajalCompliancesRepository.create(data);
    return this.tjajalCompliancesRepository.save(newCompliance);
  }

  async findAll(): Promise<TjajalCompliance[]> {
    return this.tjajalCompliancesRepository.find({
      relations: [
        'caseFile',
        'authorityCompliances',
        'pntRequests',
        'tjajalPromotions',
        'setj',
        'amparoCompliances',
      ],
    });
  }

  async findOne(id: number): Promise<TjajalCompliance> {
    const compliance = await this.tjajalCompliancesRepository.findOne({
      where: { id },
      relations: [
        'caseFile',
        'authorityCompliances',
        'pntRequests',
        'tjajalPromotions',
        'setj',
        'amparoCompliances',
      ],
    });
    if (!compliance) {
      throw new NotFoundException(`TjajalCompliance with ID ${id} not found`);
    }
    return compliance;
  }

  async update(id: number, data: Partial<TjajalCompliance>): Promise<TjajalCompliance> {
    const compliance = await this.findOne(id);
    this.tjajalCompliancesRepository.merge(compliance, data);
    return this.tjajalCompliancesRepository.save(compliance);
  }

  async remove(id: number): Promise<void> {
    const result = await this.tjajalCompliancesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`TjajalCompliance with ID ${id} not found`);
    }
  }
}