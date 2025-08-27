import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notary } from './notary.entity';

@Injectable()
export class NotariesService {
  constructor(
    @InjectRepository(Notary)
    private notariesRepository: Repository<Notary>,
  ) {}

  async create(data: Partial<Notary>): Promise<Notary> {
    const newNotary = this.notariesRepository.create(data);
    return this.notariesRepository.save(newNotary);
  }

  async findAll(): Promise<Notary[]> {
    return this.notariesRepository.find({ relations: ['notarialTerms'] });
  }

  async findOne(id: number): Promise<Notary> {
    const notary = await this.notariesRepository.findOne({ where: { id }, relations: ['notarialTerms'] });
    if (!notary) {
      throw new NotFoundException(`Notary with ID ${id} not found`);
    }
    return notary;
  }

  async update(id: number, data: Partial<Notary>): Promise<Notary> {
    const notary = await this.findOne(id);
    this.notariesRepository.merge(notary, data);
    return this.notariesRepository.save(notary);
  }

  async remove(id: number): Promise<void> {
    const result = await this.notariesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Notary with ID ${id} not found`);
    }
  }
}