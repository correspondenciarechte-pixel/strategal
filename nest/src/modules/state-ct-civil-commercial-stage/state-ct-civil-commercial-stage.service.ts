import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StateCtCivilCommercialStage } from './state-ct-civil-commercial-stage.entity';

@Injectable()
export class StateCtCivilCommercialStagesService {
  constructor(
    @InjectRepository(StateCtCivilCommercialStage)
    private stagesRepository: Repository<StateCtCivilCommercialStage>,
  ) {}

  async create(data: Partial<StateCtCivilCommercialStage>): Promise<StateCtCivilCommercialStage> {
    const newStage = this.stagesRepository.create(data);
    return this.stagesRepository.save(newStage);
  }

  async findAll(): Promise<StateCtCivilCommercialStage[]> {
    return this.stagesRepository.find({ relations: ['cdState', 'createdBy'] });
  }

  async findOne(id: number): Promise<StateCtCivilCommercialStage> {
    const stage = await this.stagesRepository.findOne({ where: { id }, relations: ['cdState', 'createdBy'] });
    if (!stage) {
      throw new NotFoundException(`StateCtCivilCommercialStage with ID ${id} not found`);
    }
    return stage;
  }

  async update(id: number, data: Partial<StateCtCivilCommercialStage>): Promise<StateCtCivilCommercialStage> {
    const stage = await this.findOne(id);
    this.stagesRepository.merge(stage, data);
    return this.stagesRepository.save(stage);
  }

  async remove(id: number): Promise<void> {
    const result = await this.stagesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`StateCtCivilCommercialStage with ID ${id} not found`);
    }
  }
}