import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CaseFileStage } from './case-file-stage.entity';

@Injectable()
export class CaseFileStagesService {
  constructor(
    @InjectRepository(CaseFileStage)
    private caseFileStagesRepository: Repository<CaseFileStage>,
  ) {}

  async create(data: Partial<CaseFileStage>): Promise<CaseFileStage> {
    const newStage = this.caseFileStagesRepository.create(data);
    return this.caseFileStagesRepository.save(newStage);
  }

  async findAll(): Promise<CaseFileStage[]> {
    return this.caseFileStagesRepository.find({ relations: ['caseFile', 'createdBy', 'documents'] });
  }

  async findOne(id: number): Promise<CaseFileStage> {
    const stage = await this.caseFileStagesRepository.findOne({ where: { id }, relations: ['caseFile', 'createdBy', 'documents'] });
    if (!stage) {
      throw new NotFoundException(`CaseFileStage with ID ${id} not found`);
    }
    return stage;
  }

  async update(id: number, data: Partial<CaseFileStage>): Promise<CaseFileStage> {
    const stage = await this.findOne(id);
    this.caseFileStagesRepository.merge(stage, data);
    return this.caseFileStagesRepository.save(stage);
  }

  async remove(id: number): Promise<void> {
    const result = await this.caseFileStagesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`CaseFileStage with ID ${id} not found`);
    }
  }
}