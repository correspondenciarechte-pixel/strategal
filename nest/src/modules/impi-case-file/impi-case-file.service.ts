import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImpiCaseFile } from './impi-case-file.entity';

@Injectable()
export class ImpiCaseFilesService {
  constructor(
    @InjectRepository(ImpiCaseFile)
    private impiCaseFilesRepository: Repository<ImpiCaseFile>,
  ) {}

  async create(data: Partial<ImpiCaseFile>): Promise<ImpiCaseFile> {
    const newCaseFile = this.impiCaseFilesRepository.create(data);
    return this.impiCaseFilesRepository.save(newCaseFile);
  }

  async findAll(): Promise<ImpiCaseFile[]> {
    return this.impiCaseFilesRepository.find({
      relations: [
        'caseFile',
        'client',
        'lawyer',
        'relatedTfjaCaseFile',
        'impiStages',
        'impiTickets',
        'impiAlerts',
        'declarationOfUses',
        'brandRenewals',
      ],
    });
  }

  async findOne(id: number): Promise<ImpiCaseFile> {
    const caseFile = await this.impiCaseFilesRepository.findOne({
      where: { id },
      relations: [
        'caseFile',
        'client',
        'lawyer',
        'relatedTfjaCaseFile',
        'impiStages',
        'impiTickets',
        'impiAlerts',
        'declarationOfUses',
        'brandRenewals',
      ],
    });
    if (!caseFile) {
      throw new NotFoundException(`ImpiCaseFile with ID ${id} not found`);
    }
    return caseFile;
  }

  async update(id: number, data: Partial<ImpiCaseFile>): Promise<ImpiCaseFile> {
    const caseFile = await this.findOne(id);
    this.impiCaseFilesRepository.merge(caseFile, data);
    return this.impiCaseFilesRepository.save(caseFile);
  }

  async remove(id: number): Promise<void> {
    const result = await this.impiCaseFilesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`ImpiCaseFile with ID ${id} not found`);
    }
  }
}