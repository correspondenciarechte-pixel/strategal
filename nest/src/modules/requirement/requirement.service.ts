import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Requirement } from './requirement.entity';

@Injectable()
export class RequirementsService {
  constructor(
    @InjectRepository(Requirement)
    private requirementsRepository: Repository<Requirement>,
  ) {}

  async create(data: Partial<Requirement>): Promise<Requirement> {
    const newRequirement = this.requirementsRepository.create(data);
    return this.requirementsRepository.save(newRequirement);
  }

  async findAll(): Promise<Requirement[]> {
    return this.requirementsRepository.find({ relations: ['proposal'] });
  }

  async findOne(id: number): Promise<Requirement> {
    const requirement = await this.requirementsRepository.findOne({ where: { id }, relations: ['proposal'] });
    if (!requirement) {
      throw new NotFoundException(`Requirement with ID ${id} not found`);
    }
    return requirement;
  }

  async update(id: number, data: Partial<Requirement>): Promise<Requirement> {
    const requirement = await this.findOne(id);
    this.requirementsRepository.merge(requirement, data);
    return this.requirementsRepository.save(requirement);
  }

  async remove(id: number): Promise<void> {
    const result = await this.requirementsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Requirement with ID ${id} not found`);
    }
  }
}