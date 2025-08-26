import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CorporateControl } from './corporate-control.entity';

@Injectable()
export class CorporateControlsService {
  constructor(
    @InjectRepository(CorporateControl)
    private corporateControlsRepository: Repository<CorporateControl>,
  ) {}

  async create(data: Partial<CorporateControl>): Promise<CorporateControl> {
    const newControl = this.corporateControlsRepository.create(data);
    return this.corporateControlsRepository.save(newControl);
  }

  async findAll(): Promise<CorporateControl[]> {
    return this.corporateControlsRepository.find({
      relations: ['caseFile', 'client', 'lawyer', 'payments', 'deeds', 'trackings'],
    });
  }

  async findOne(id: number): Promise<CorporateControl> {
    const control = await this.corporateControlsRepository.findOne({
      where: { id },
      relations: ['caseFile', 'client', 'lawyer', 'payments', 'deeds', 'trackings'],
    });
    if (!control) {
      throw new NotFoundException(`CorporateControl with ID ${id} not found`);
    }
    return control;
  }

  async update(id: number, data: Partial<CorporateControl>): Promise<CorporateControl> {
    const control = await this.findOne(id);
    this.corporateControlsRepository.merge(control, data);
    return this.corporateControlsRepository.save(control);
  }

  async remove(id: number): Promise<void> {
    const result = await this.corporateControlsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`CorporateControl with ID ${id} not found`);
    }
  }
}