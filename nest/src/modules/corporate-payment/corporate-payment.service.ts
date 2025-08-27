import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CorporatePayment } from './corporate-payment.entity';

@Injectable()
export class CorporatePaymentsService {
  constructor(
    @InjectRepository(CorporatePayment)
    private corporatePaymentsRepository: Repository<CorporatePayment>,
  ) {}

  async create(data: Partial<CorporatePayment>): Promise<CorporatePayment> {
    const newPayment = this.corporatePaymentsRepository.create(data);
    return this.corporatePaymentsRepository.save(newPayment);
  }

  async findAll(): Promise<CorporatePayment[]> {
    return this.corporatePaymentsRepository.find({ relations: ['control'] });
  }

  async findOne(id: number): Promise<CorporatePayment> {
    const payment = await this.corporatePaymentsRepository.findOne({ where: { id }, relations: ['control'] });
    if (!payment) {
      throw new NotFoundException(`CorporatePayment with ID ${id} not found`);
    }
    return payment;
  }

  async update(id: number, data: Partial<CorporatePayment>): Promise<CorporatePayment> {
    const payment = await this.findOne(id);
    this.corporatePaymentsRepository.merge(payment, data);
    return this.corporatePaymentsRepository.save(payment);
  }

  async remove(id: number): Promise<void> {
    const result = await this.corporatePaymentsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`CorporatePayment with ID ${id} not found`);
    }
  }
}