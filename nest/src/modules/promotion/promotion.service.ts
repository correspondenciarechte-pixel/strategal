import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Promotion } from './promotion.entity';

@Injectable()
export class PromotionsService {
  constructor(
    @InjectRepository(Promotion)
    private promotionsRepository: Repository<Promotion>,
  ) {}

  async create(data: Partial<Promotion>): Promise<Promotion> {
    const newPromotion = this.promotionsRepository.create(data);
    return this.promotionsRepository.save(newPromotion);
  }

  async findAll(): Promise<Promotion[]> {
    return this.promotionsRepository.find({ relations: ['caseFile', 'documents'] });
  }

  async findOne(id: number): Promise<Promotion> {
    const promotion = await this.promotionsRepository.findOne({ where: { id }, relations: ['caseFile', 'documents'] });
    if (!promotion) {
      throw new NotFoundException(`Promotion with ID ${id} not found`);
    }
    return promotion;
  }

  async update(id: number, data: Partial<Promotion>): Promise<Promotion> {
    const promotion = await this.findOne(id);
    this.promotionsRepository.merge(promotion, data);
    return this.promotionsRepository.save(promotion);
  }

  async remove(id: number): Promise<void> {
    const result = await this.promotionsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Promotion with ID ${id} not found`);
    }
  }
}