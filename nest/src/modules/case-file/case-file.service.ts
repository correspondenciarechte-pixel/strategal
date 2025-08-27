import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CaseFile } from './case-file.entity';

@Injectable()
export class CaseFilesService {
  constructor(
    @InjectRepository(CaseFile)
    private caseFilesRepository: Repository<CaseFile>,
  ) {}

  async create(data: Partial<CaseFile>): Promise<CaseFile> {
    const newCaseFile = this.caseFilesRepository.create(data);
    return this.caseFilesRepository.save(newCaseFile);
  }

  async findAll(): Promise<CaseFile[]> {
    return this.caseFilesRepository.find({
      relations: [
        'client',
        'lawyer',
        'stages',
        'promotions',
        'appeals',
        'suspensions',
        'documents',
        'tasks',
        'legalTerms',
        'alerts',
        'communications',
        'tjajalCompliances',
        'impiCaseFiles',
        'corporateControls',
      ],
    });
  }

  async findOne(id: number): Promise<CaseFile> {
    const caseFile = await this.caseFilesRepository.findOne({
      where: { id },
      relations: [
        'client',
        'lawyer',
        'stages',
        'promotions',
        'appeals',
        'suspensions',
        'documents',
        'tasks',
        'legalTerms',
        'alerts',
        'communications',
        'tjajalCompliances',
        'impiCaseFiles',
        'corporateControls',
      ],
    });
    if (!caseFile) {
      throw new NotFoundException(`CaseFile with ID ${id} not found`);
    }
    return caseFile;
  }

  async update(id: number, data: Partial<CaseFile>): Promise<CaseFile> {
    const caseFile = await this.findOne(id);
    this.caseFilesRepository.merge(caseFile, data);
    return this.caseFilesRepository.save(caseFile);
  }

  async remove(id: number): Promise<void> {
    const result = await this.caseFilesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`CaseFile with ID ${id} not found`);
    }
  }
}