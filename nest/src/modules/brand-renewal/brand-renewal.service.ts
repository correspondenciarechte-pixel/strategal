import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BrandRenewal } from './brand-renewal.entity';

@Injectable()
export class BrandRenewalsService {
  constructor(
    @InjectRepository(BrandRenewal)
    private brandRenewalsRepository: Repository<BrandRenewal>,
  ) {}

  async create(data: Partial<BrandRenewal>): Promise<BrandRenewal> {
    const newRenewal = this.brandRenewalsRepository.create(data);
    return this.brandRenewalsRepository.save(newRenewal);
  }

  async findAll(): Promise<BrandRenewal[]> {
    return this.brandRenewalsRepository.find({ relations: ['impiCaseFile'] });
  }

  async findOne(id: number): Promise<BrandRenewal> {
    const renewal = await this.brandRenewalsRepository.findOne({ where: { id }, relations: ['impiCaseFile'] });
    if (!renewal) {
      throw new NotFoundException(`BrandRenewal with ID ${id} not found`);
    }
    return renewal;
  }

  async update(id: number, data: Partial<BrandRenewal>): Promise<BrandRenewal> {
    const renewal = await this.findOne(id);
    this.brandRenewalsRepository.merge(renewal, data);
    return this.brandRenewalsRepository.save(renewal);
  }

  async remove(id: number): Promise<void> {
    const result = await this.brandRenewalsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`BrandRenewal with ID ${id} not found`);
    }
  }
}