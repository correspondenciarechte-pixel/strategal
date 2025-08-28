import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LegalTerm } from './legal-term.entity';

@Injectable()
export class LegalTermsService {
  constructor(
    @InjectRepository(LegalTerm)
    private legalTermsRepository: Repository<LegalTerm>,
  ) {}

  async create(data: Partial<LegalTerm>): Promise<LegalTerm> {
    const newTerm = this.legalTermsRepository.create(data);
    return this.legalTermsRepository.save(newTerm);
  }

  async findAll(): Promise<LegalTerm[]> {
    return this.legalTermsRepository.find({ relations: ['caseFile'] });
  }

  async findOne(id: number): Promise<LegalTerm> {
    const term = await this.legalTermsRepository.findOne({ where: { id }, relations: ['caseFile'] });
    if (!term) {
      throw new NotFoundException(`LegalTerm with ID ${id} not found`);
    }
    return term;
  }

  async update(id: number, data: Partial<LegalTerm>): Promise<LegalTerm> {
    const term = await this.findOne(id);
    this.legalTermsRepository.merge(term, data);
    return this.legalTermsRepository.save(term);
  }

  async remove(id: number): Promise<void> {
    const result = await this.legalTermsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`LegalTerm with ID ${id} not found`);
    }
  }
}