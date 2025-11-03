import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImpiAlert } from './impi-alerts.entity';

@Injectable()
export class ImpiAlertsService {
  constructor(
    @InjectRepository(ImpiAlert)
    private impiAlertsRepository: Repository<ImpiAlert>,
  ) {}

  async create(data: Partial<ImpiAlert>): Promise<ImpiAlert> {
    const newAlert = this.impiAlertsRepository.create(data);
    return this.impiAlertsRepository.save(newAlert);
  }

  async findAll(): Promise<ImpiAlert[]> {
    return this.impiAlertsRepository.find({ relations: ['impiCaseFile'] });
  }

  async findOne(id: number): Promise<ImpiAlert> {
    const alert = await this.impiAlertsRepository.findOne({ where: { id }, relations: ['impiCaseFile'] });
    if (!alert) {
      throw new NotFoundException(`ImpiAlert with ID ${id} not found`);
    }
    return alert;
  }

  async update(id: number, data: Partial<ImpiAlert>): Promise<ImpiAlert> {
    const alert = await this.findOne(id);
    this.impiAlertsRepository.merge(alert, data);
    return this.impiAlertsRepository.save(alert);
  }

  async remove(id: number): Promise<void> {
    const result = await this.impiAlertsRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`ImpiAlert with ID ${id} not found`);
    }
  }
}