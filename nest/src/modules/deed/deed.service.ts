import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deed } from './deed.entity';

@Injectable()
export class DeedsService {
  constructor(
    @InjectRepository(Deed)
    private deedsRepository: Repository<Deed>,
  ) {}

  async create(data: Partial<Deed>): Promise<Deed> {
    const newDeed = this.deedsRepository.create(data);
    return this.deedsRepository.save(newDeed);
  }

  async findAll(): Promise<Deed[]> {
    return this.deedsRepository.find({ relations: ['control'] });
  }

  async findOne(id: number): Promise<Deed> {
    const deed = await this.deedsRepository.findOne({ where: { id }, relations: ['control'] });
    if (!deed) {
      throw new NotFoundException(`Deed with ID ${id} not found`);
    }
    return deed;
  }

  async update(id: number, data: Partial<Deed>): Promise<Deed> {
    const deed = await this.findOne(id);
    this.deedsRepository.merge(deed, data);
    return this.deedsRepository.save(deed);
  }

  async remove(id: number): Promise<void> {
    const result = await this.deedsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Deed with ID ${id} not found`);
    }
  }
}