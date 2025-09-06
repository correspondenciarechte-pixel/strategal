import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './task.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    @InjectRepository(CaseFile)
    private caseFileRepository: Repository<CaseFile>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(data: Partial<Task>): Promise<Task> {
    const newTask = this.tasksRepository.create(data);
    return this.tasksRepository.save(newTask);
  }

  async findAll(): Promise<Task[]> {
    return this.tasksRepository.find({ relations: ['caseFile', 'assignedTo'] });
  }

  async findOne(id: number): Promise<Task> {
    const task = await this.tasksRepository.findOne({ where: { id }, relations: ['caseFile', 'assignedTo'] });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    return task;
  }

  async update(id: number, data: Partial<Task>): Promise<Task> {
    const task = await this.findOne(id);
    this.tasksRepository.merge(task, data);
    return this.tasksRepository.save(task);
  }

  async remove(id: number): Promise<void> {
    const result = await this.tasksRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
  }

  async createForCaseFile(caseFileId: number, taskData: Partial<Task>): Promise<Task> {
    // Validate that the case file exists
    const caseFile = await this.caseFileRepository.findOne({ where: { id: caseFileId } });
    if (!caseFile) {
      throw new NotFoundException(`Case file with ID ${caseFileId} not found`);
    }

    const newTask = this.tasksRepository.create({
      ...taskData,
      caseFile: caseFile
    });
    return this.tasksRepository.save(newTask);
  }

  async assignToUser(taskId: number, userId: number): Promise<Task> {
    const task = await this.findOne(taskId);
    
    // Validate that the user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }
    
    task.assignedTo = user;
    return this.tasksRepository.save(task);
  }

  async findByCaseFile(caseFileId: number): Promise<Task[]> {
    return this.tasksRepository.find({
      where: { caseFile: { id: caseFileId } },
      relations: ['assignedTo', 'caseFile']
    });
  }
}
