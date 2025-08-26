import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImpiStage } from './impi-stage.entity';

@Injectable()
export class ImpiStagesService {
  constructor(
    @InjectRepository(ImpiStage)
    private impiStagesRepository: Repository<ImpiStage>,
  ) {}

  async create(data: Partial<ImpiStage>): Promise<ImpiStage> {
    const newStage = this.impiStagesRepository.create(data);
    return this.impiStagesRepository.save(newStage);
  }

  async findAll(): Promise<ImpiStage[]> {
    return this.impiStagesRepository.find({ relations: ['impiCaseFile'] });
  }

  async findOne(id: number): Promise<ImpiStage> {
    const stage = await this.impiStagesRepository.findOne({ where: { id }, relations: ['impiCaseFile'] });
    if (!stage) {
      throw new NotFoundException(`ImpiStage with ID ${id} not found`);
    }
    return stage;
  }

  async update(id: number, data: Partial<ImpiStage>): Promise<ImpiStage> {
    const stage = await this.findOne(id);
    this.impiStagesRepository.merge(stage, data);
    return this.impiStagesRepository.save(stage);
  }

  async remove(id: number): Promise<void> {
    const result = await this.impiStagesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`ImpiStage with ID ${id} not found`);
    }
  }
}