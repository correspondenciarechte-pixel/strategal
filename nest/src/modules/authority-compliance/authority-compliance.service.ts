import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthorityCompliance } from './authority-compliance.entity';

@Injectable()
export class AuthorityCompliancesService {
  constructor(
    @InjectRepository(AuthorityCompliance)
    private authorityCompliancesRepository: Repository<AuthorityCompliance>,
  ) {}

  async create(data: Partial<AuthorityCompliance>): Promise<AuthorityCompliance> {
    const newAuthorityCompliance = this.authorityCompliancesRepository.create(data);
    return this.authorityCompliancesRepository.save(newAuthorityCompliance);
  }

  async findAll(): Promise<AuthorityCompliance[]> {
    return this.authorityCompliancesRepository.find({ relations: ['compliance', 'authority'] });
  }

  async findOne(id: number): Promise<AuthorityCompliance> {
    const authorityCompliance = await this.authorityCompliancesRepository.findOne({ where: { id }, relations: ['compliance', 'authority'] });
    if (!authorityCompliance) {
      throw new NotFoundException(`AuthorityCompliance with ID ${id} not found`);
    }
    return authorityCompliance;
  }

  async update(id: number, data: Partial<AuthorityCompliance>): Promise<AuthorityCompliance> {
    const authorityCompliance = await this.findOne(id);
    this.authorityCompliancesRepository.merge(authorityCompliance, data);
    return this.authorityCompliancesRepository.save(authorityCompliance);
  }

  async remove(id: number): Promise<void> {
    const result = await this.authorityCompliancesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`AuthorityCompliance with ID ${id} not found`);
    }
  }
}