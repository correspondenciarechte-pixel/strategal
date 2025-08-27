import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Suspension } from './suspension.entity';

@Injectable()
export class SuspensionsService {
  constructor(
    @InjectRepository(Suspension)
    private suspensionsRepository: Repository<Suspension>,
  ) {}

  async create(data: Partial<Suspension>): Promise<Suspension> {
    const newSuspension = this.suspensionsRepository.create(data);
    return this.suspensionsRepository.save(newSuspension);
  }

  async findAll(): Promise<Suspension[]> {
    return this.suspensionsRepository.find({ relations: ['caseFile', 'documents'] });
  }

  async findOne(id: number): Promise<Suspension> {
    const suspension = await this.suspensionsRepository.findOne({ where: { id }, relations: ['caseFile', 'documents'] });
    if (!suspension) {
      throw new NotFoundException(`Suspension with ID ${id} not found`);
    }
    return suspension;
  }

  async update(id: number, data: Partial<Suspension>): Promise<Suspension> {
    const suspension = await this.findOne(id);
    this.suspensionsRepository.merge(suspension, data);
    return this.suspensionsRepository.save(suspension);
  }

  async remove(id: number): Promise<void> {
    const result = await this.suspensionsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Suspension with ID ${id} not found`);
    }
  }
}