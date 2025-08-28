import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Setj } from './setj.entity';

@Injectable()
export class SetjService {
  constructor(
    @InjectRepository(Setj)
    private setjRepository: Repository<Setj>,
  ) {}

  async create(data: Partial<Setj>): Promise<Setj> {
    const newSetj = this.setjRepository.create(data);
    return this.setjRepository.save(newSetj);
  }

  async findAll(): Promise<Setj[]> {
    return this.setjRepository.find({ relations: ['compliance'] });
  }

  async findOne(id: number): Promise<Setj> {
    const setj = await this.setjRepository.findOne({ where: { id }, relations: ['compliance'] });
    if (!setj) {
      throw new NotFoundException(`Setj with ID ${id} not found`);
    }
    return setj;
  }

  async update(id: number, data: Partial<Setj>): Promise<Setj> {
    const setj = await this.findOne(id);
    this.setjRepository.merge(setj, data);
    return this.setjRepository.save(setj);
  }

  async remove(id: number): Promise<void> {
    const result = await this.setjRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Setj with ID ${id} not found`);
    }
  }
}