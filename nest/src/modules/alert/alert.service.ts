import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alert } from './alert.entity';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert)
    private alertsRepository: Repository<Alert>,
  ) {}

  async create(data: Partial<Alert>): Promise<Alert> {
    const newAlert = this.alertsRepository.create(data);
    return this.alertsRepository.save(newAlert);
  }

  async findAll(): Promise<Alert[]> {
    return this.alertsRepository.find({ relations: ['caseFile', 'handledBy'] });
  }

  async findOne(id: number): Promise<Alert> {
    const alert = await this.alertsRepository.findOne({ where: { id }, relations: ['caseFile', 'handledBy'] });
    if (!alert) {
      throw new NotFoundException(`Alert with ID ${id} not found`);
    }
    return alert;
  }

  async update(id: number, data: Partial<Alert>): Promise<Alert> {
    const alert = await this.findOne(id);
    this.alertsRepository.merge(alert, data);
    return this.alertsRepository.save(alert);
  }

  async remove(id: number): Promise<void> {
      const result = await this.alertsRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`Alert with ID ${id} not found`);
      }
    }
}