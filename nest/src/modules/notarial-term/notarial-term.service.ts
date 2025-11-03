import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotarialTerm } from './notarial-term.entity';

@Injectable()
export class NotarialTermsService {
  constructor(
    @InjectRepository(NotarialTerm)
    private notarialTermsRepository: Repository<NotarialTerm>,
  ) {}

  async create(data: Partial<NotarialTerm>): Promise<NotarialTerm> {
    const newTerm = this.notarialTermsRepository.create(data);
    return this.notarialTermsRepository.save(newTerm);
  }

  async findAll(): Promise<NotarialTerm[]> {
    return this.notarialTermsRepository.find({ relations: ['notary', 'act'] });
  }

  async findOne(id: number): Promise<NotarialTerm> {
    const term = await this.notarialTermsRepository.findOne({ where: { id }, relations: ['notary', 'act'] });
    if (!term) {
      throw new NotFoundException(`NotarialTerm with ID ${id} not found`);
    }
    return term;
  }

  async update(id: number, data: Partial<NotarialTerm>): Promise<NotarialTerm> {
    const term = await this.findOne(id);
    this.notarialTermsRepository.merge(term, data);
    return this.notarialTermsRepository.save(term);
  }

  async remove(id: number): Promise<void> {
    const result = await this.notarialTermsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`NotarialTerm with ID ${id} not found`);
    }
  }
}