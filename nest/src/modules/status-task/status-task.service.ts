import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StatusTask } from './status-task.entity';

@Injectable()
export class StatusTaskService {
  constructor(
    @InjectRepository(StatusTask)
    private statusTaskRepository: Repository<StatusTask>,
  ) {}


  async Create(name: string): Promise<StatusTask> {
    const statusTask = this.statusTaskRepository.create({ name });
    return await this.statusTaskRepository.save(statusTask);
  }

  async SeedStatuses(statusNames: string[]): Promise<void> {
    for (const statusName of statusNames) {
      const existing = await this.statusTaskRepository.findOne({
        where: { name: statusName }
      });

      if (!existing) {
        await this.Create(statusName);
      }
    }
  }
}
