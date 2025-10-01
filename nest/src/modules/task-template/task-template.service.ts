import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { TaskTemplate } from './task-template.entity';
import { TaskTemplateDto } from './dto/task-template.dto';
import { UpdateTaskTemplateDto } from './dto/update-task-template.dto';

@Injectable()
export class TaskTemplateService {
  constructor(
    @InjectRepository(TaskTemplate)
    private readonly taskTemplateRepository: Repository<TaskTemplate>,
  ) {}

  async create(dto: TaskTemplateDto): Promise<TaskTemplate> {
    const template = this.taskTemplateRepository.create(dto);
    return await this.taskTemplateRepository.save(template);
  }

  async findAll(): Promise<TaskTemplate[]> {
    return await this.taskTemplateRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<TaskTemplate> {
    const template = await this.taskTemplateRepository.findOneBy({ id });
    if (!template) {
      throw new NotFoundException(`TaskTemplate con id ${id} no existe`);
    }
    return template;
  }

  async update(id: number, dto: UpdateTaskTemplateDto): Promise<TaskTemplate> {
    const template = await this.findOne(id);
    Object.assign(template, dto);
    return this.taskTemplateRepository.save(template);
  }

  async remove(id: number): Promise<void> {
    const template = await this.findOne(id);
    await this.taskTemplateRepository.remove(template);
  }

 async findLastDays(days: number): Promise<TaskTemplate[]> {
  const today = new Date();
  const pastDate = new Date(today);
  pastDate.setDate(today.getDate() - days);
  
  pastDate.setHours(0, 0, 0, 0);

  return await this.taskTemplateRepository.find({
    where: { createdAt: MoreThanOrEqual(pastDate) },
    order: { createdAt: 'DESC' },
    });
  }


  async saveTaskData(templateId: number, taskDataJson: string): Promise<TaskTemplate> {
    const template = await this.findOne(templateId);
    template.taskData = taskDataJson;
    return await this.taskTemplateRepository.save(template);
  }
}
