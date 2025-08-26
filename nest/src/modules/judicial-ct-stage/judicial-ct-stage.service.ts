import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JudicialCtStage } from './judicial-ct-stage.entity';

@Injectable()
export class JudicialCtStagesService {
  constructor(
    @InjectRepository(JudicialCtStage)
    private stagesRepository: Repository<JudicialCtStage>,
  ) {}

  async create(data: Partial<JudicialCtStage>): Promise<JudicialCtStage> {
    const newStage = this.stagesRepository.create(data);
    return this.stagesRepository.save(newStage);
  }

  async findAll(): Promise<JudicialCtStage[]> {
    return this.stagesRepository.find({ relations: ['cdJudicial', 'createdBy'] });
  }

  async findOne(id: number): Promise<JudicialCtStage> {
    const stage = await this.stagesRepository.findOne({ where: { id }, relations: ['cdJudicial', 'createdBy'] });
    if (!stage) {
      throw new NotFoundException(`JudicialCtStage with ID ${id} not found`);
    }
    return stage;
  }

  async update(id: number, data: Partial<JudicialCtStage>): Promise<JudicialCtStage> {
    const stage = await this.findOne(id);
    this.stagesRepository.merge(stage, data);
    return this.stagesRepository.save(stage);
  }

  async remove(id: number): Promise<void> {
    const result = await this.stagesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`JudicialCtStage with ID ${id} not found`);
    }
  }
}