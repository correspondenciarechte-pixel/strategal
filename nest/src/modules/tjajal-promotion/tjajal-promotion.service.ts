import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TjajalPromotion } from './tjajal-promotion.entity';

@Injectable()
export class TjajalPromotionsService {
  constructor(
    @InjectRepository(TjajalPromotion)
    private tjajalPromotionsRepository: Repository<TjajalPromotion>,
  ) {}

  async create(data: Partial<TjajalPromotion>): Promise<TjajalPromotion> {
    const newPromotion = this.tjajalPromotionsRepository.create(data);
    return this.tjajalPromotionsRepository.save(newPromotion);
  }

  async findAll(): Promise<TjajalPromotion[]> {
    return this.tjajalPromotionsRepository.find({ relations: ['compliance'] });
  }

  async findOne(id: number): Promise<TjajalPromotion> {
    const promotion = await this.tjajalPromotionsRepository.findOne({ where: { id }, relations: ['compliance'] });
    if (!promotion) {
      throw new NotFoundException(`TjajalPromotion with ID ${id} not found`);
    }
    return promotion;
  }

  async update(id: number, data: Partial<TjajalPromotion>): Promise<TjajalPromotion> {
    const promotion = await this.findOne(id);
    this.tjajalPromotionsRepository.merge(promotion, data);
    return this.tjajalPromotionsRepository.save(promotion);
  }

  async remove(id: number): Promise<void> {
    const result = await this.tjajalPromotionsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`TjajalPromotion with ID ${id} not found`);
    }
  }
}