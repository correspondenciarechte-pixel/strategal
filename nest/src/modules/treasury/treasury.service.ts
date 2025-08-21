import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Treasury } from './treasury.entity';

@Injectable()
export class TreasuryService {
  constructor(
    @InjectRepository(Treasury)
    private treasuryRepository: Repository<Treasury>,
  ) {}

  async create(data: Partial<Treasury>): Promise<Treasury> {
    const newEntry = this.treasuryRepository.create(data);
    return this.treasuryRepository.save(newEntry);
  }

  async findAll(): Promise<Treasury[]> {
    return this.treasuryRepository.find({ relations: ['task', 'requestingLawyer', 'assignedTo'] });
  }

  async findOne(id: number): Promise<Treasury> {
    const entry = await this.treasuryRepository.findOne({ where: { id }, relations: ['task', 'requestingLawyer', 'assignedTo'] });
    if (!entry) {
      throw new NotFoundException(`Treasury entry with ID ${id} not found`);
    }
    return entry;
  }

  async update(id: number, data: Partial<Treasury>): Promise<Treasury> {
    const entry = await this.findOne(id);
    this.treasuryRepository.merge(entry, data);
    return this.treasuryRepository.save(entry);
  }

  async remove(id: number): Promise<void> {
    const result = await this.treasuryRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Treasury entry with ID ${id} not found`);
    }
  }
}