import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AmparoCompliance } from './amparo-compliance.entity';

@Injectable()
export class AmparoCompliancesService {
  constructor(
    @InjectRepository(AmparoCompliance)
    private amparoCompliancesRepository: Repository<AmparoCompliance>,
  ) {}

  async create(data: Partial<AmparoCompliance>): Promise<AmparoCompliance> {
    const newAmparoCompliance = this.amparoCompliancesRepository.create(data);
    return this.amparoCompliancesRepository.save(newAmparoCompliance);
  }

  async findAll(): Promise<AmparoCompliance[]> {
    return this.amparoCompliancesRepository.find({ relations: ['compliance'] });
  }

  async findOne(id: number): Promise<AmparoCompliance> {
    const amparoCompliance = await this.amparoCompliancesRepository.findOne({ where: { id }, relations: ['compliance'] });
    if (!amparoCompliance) {
      throw new NotFoundException(`AmparoCompliance with ID ${id} not found`);
    }
    return amparoCompliance;
  }

  async update(id: number, data: Partial<AmparoCompliance>): Promise<AmparoCompliance> {
    const amparoCompliance = await this.findOne(id);
    this.amparoCompliancesRepository.merge(amparoCompliance, data);
    return this.amparoCompliancesRepository.save(amparoCompliance);
  }

  async remove(id: number): Promise<void> {
    const result = await this.amparoCompliancesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`AmparoCompliance with ID ${id} not found`);
    }
  }
}