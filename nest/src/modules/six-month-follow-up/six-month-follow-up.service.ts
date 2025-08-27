import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SixMonthFollowUp } from './six-month-follow-up.entity';

@Injectable()
export class SixMonthFollowUpsService {
  constructor(
    @InjectRepository(SixMonthFollowUp)
    private followUpsRepository: Repository<SixMonthFollowUp>,
  ) {}

  async create(data: Partial<SixMonthFollowUp>): Promise<SixMonthFollowUp> {
    const newFollowUp = this.followUpsRepository.create(data);
    return this.followUpsRepository.save(newFollowUp);
  }

  async findAll(): Promise<SixMonthFollowUp[]> {
    return this.followUpsRepository.find({ relations: ['impiCaseFile'] });
  }

  async findOne(id: number): Promise<SixMonthFollowUp> {
    const followUp = await this.followUpsRepository.findOne({ where: { id }, relations: ['impiCaseFile'] });
    if (!followUp) {
      throw new NotFoundException(`SixMonthFollowUp with ID ${id} not found`);
    }
    return followUp;
  }

  async update(id: number, data: Partial<SixMonthFollowUp>): Promise<SixMonthFollowUp> {
    const followUp = await this.findOne(id);
    this.followUpsRepository.merge(followUp, data);
    return this.followUpsRepository.save(followUp);
  }

  async remove(id: number): Promise<void> {
    const result = await this.followUpsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`SixMonthFollowUp with ID ${id} not found`);
    }
  }
}