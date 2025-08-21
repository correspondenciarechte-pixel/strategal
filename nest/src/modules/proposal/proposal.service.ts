import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Proposal } from './proposal.entity';

@Injectable()
export class ProposalsService {
  constructor(
    @InjectRepository(Proposal)
    private proposalsRepository: Repository<Proposal>,
  ) {}

  async create(data: Partial<Proposal>): Promise<Proposal> {
    const newProposal = this.proposalsRepository.create(data);
    return this.proposalsRepository.save(newProposal);
  }

  async findAll(): Promise<Proposal[]> {
    return this.proposalsRepository.find({ relations: ['client', 'requirement'] });
  }

  async findOne(id: number): Promise<Proposal> {
    const proposal = await this.proposalsRepository.findOne({ where: { id }, relations: ['client', 'requirement'] });
    if (!proposal) {
      throw new NotFoundException(`Proposal with ID ${id} not found`);
    }
    return proposal;
  }

  async update(id: number, data: Partial<Proposal>): Promise<Proposal> {
    const proposal = await this.findOne(id);
    this.proposalsRepository.merge(proposal, data);
    return this.proposalsRepository.save(proposal);
  }

  async remove(id: number): Promise<void> {
    const result = await this.proposalsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Proposal with ID ${id} not found`);
    }
  }
}