import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Priority } from './priority.entity';

@Injectable()
export class PriorityService {
  constructor(
    @InjectRepository(Priority)
    private priorityRepository: Repository<Priority>,
  ) {}

  async findAll(): Promise<Priority[]> {
    return this.priorityRepository.find({
      where: { isActive: true },
      order: { order: 'ASC' }
    });
  }

  async findOne(id: number): Promise<Priority> {
    return this.priorityRepository.findOne({ where: { id } });
  }

  async findByName(name: string): Promise<Priority> {
    return this.priorityRepository.findOne({ where: { name } });
  }

  async create(priorityData: Partial<Priority>): Promise<Priority> {
    const priority = this.priorityRepository.create(priorityData);
    return this.priorityRepository.save(priority);
  }

  async update(id: number, priorityData: Partial<Priority>): Promise<Priority> {
    await this.priorityRepository.update(id, priorityData);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.priorityRepository.delete(id);
  }

  async softDelete(id: number): Promise<void> {
    await this.priorityRepository.update(id, { isActive: false });
  }

  async reorderPriorities(priorityIds: number[]): Promise<void> {
    for (let i = 0; i < priorityIds.length; i++) {
      await this.priorityRepository.update(priorityIds[i], { order: i + 1 });
    }
  }
}
