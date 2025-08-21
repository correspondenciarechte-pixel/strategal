import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StateCtStage } from './state-ct-stage.entity';

@Injectable()
export class StateCtStagesService {
  constructor(
    @InjectRepository(StateCtStage)
    private stagesRepository: Repository<StateCtStage>,
  ) {}

  async create(data: Partial<StateCtStage>): Promise<StateCtStage> {
    const newStage = this.stagesRepository.create(data);
    return this.stagesRepository.save(newStage);
  }

  async findAll(): Promise<StateCtStage[]> {
    return this.stagesRepository.find({ relations: ['StateCt', 'createdBy'] });
  }

  async findOne(id: number): Promise<StateCtStage> {
    const stage = await this.stagesRepository.findOne({ where: { id }, relations: ['StateCt', 'createdBy'] });
    if (!stage) {
      throw new NotFoundException(`StateCtStage with ID ${id} not found`);
    }
    return stage;
  }

  async update(id: number, data: Partial<StateCtStage>): Promise<StateCtStage> {
    const stage = await this.findOne(id);
    this.stagesRepository.merge(stage, data);
    return this.stagesRepository.save(stage);
  }

  async remove(id: number): Promise<void> {
    const result = await this.stagesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`StateCtStage with ID ${id} not found`);
    }
  }
}