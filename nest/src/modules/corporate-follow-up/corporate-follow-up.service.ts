import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CorporateFollowUp } from './corporate-follow-up.entity';

@Injectable()
export class CorporateFollowUpsService {
  constructor(
    @InjectRepository(CorporateFollowUp)
    private corporateFollowUpsRepository: Repository<CorporateFollowUp>,
  ) {}

  async create(data: Partial<CorporateFollowUp>): Promise<CorporateFollowUp> {
    const newFollowUp = this.corporateFollowUpsRepository.create(data);
    return this.corporateFollowUpsRepository.save(newFollowUp);
  }

  async findAll(): Promise<CorporateFollowUp[]> {
    return this.corporateFollowUpsRepository.find({ relations: ['control'] });
  }

  async findOne(id: number): Promise<CorporateFollowUp> {
    const followUp = await this.corporateFollowUpsRepository.findOne({ where: { id }, relations: ['control'] });
    if (!followUp) {
      throw new NotFoundException(`CorporateFollowUp with ID ${id} not found`);
    }
    return followUp;
  }

  async update(id: number, data: Partial<CorporateFollowUp>): Promise<CorporateFollowUp> {
    const followUp = await this.findOne(id);
    this.corporateFollowUpsRepository.merge(followUp, data);
    return this.corporateFollowUpsRepository.save(followUp);
  }

  async remove(id: number): Promise<void> {
    const result = await this.corporateFollowUpsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`CorporateFollowUp with ID ${id} not found`);
    }
  }
}