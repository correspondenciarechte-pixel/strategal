import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotarialAct } from './notarial-act.entity';

@Injectable()
export class NotarialActsService {
  constructor(
    @InjectRepository(NotarialAct)
    private notarialActsRepository: Repository<NotarialAct>,
  ) {}

  async create(data: Partial<NotarialAct>): Promise<NotarialAct> {
    const newAct = this.notarialActsRepository.create(data);
    return this.notarialActsRepository.save(newAct);
  }

  async findAll(): Promise<NotarialAct[]> {
    return this.notarialActsRepository.find({ relations: ['notarialTerms'] });
  }

  async findOne(id: number): Promise<NotarialAct> {
    const act = await this.notarialActsRepository.findOne({ where: { id }, relations: ['notarialTerms'] });
    if (!act) {
      throw new NotFoundException(`NotarialAct with ID ${id} not found`);
    }
    return act;
  }

  async update(id: number, data: Partial<NotarialAct>): Promise<NotarialAct> {
    const act = await this.findOne(id);
    this.notarialActsRepository.merge(act, data);
    return this.notarialActsRepository.save(act);
  }

  async remove(id: number): Promise<void> {
    const result = await this.notarialActsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`NotarialAct with ID ${id} not found`);
    }
  }
}