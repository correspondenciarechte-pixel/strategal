import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './task.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    @InjectRepository(CaseFile)
    private caseFileRepository: Repository<CaseFile>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async createTask(data: CreateTaskDto): Promise<Task> {
    const newTask = this.tasksRepository.create(data);
    return this.tasksRepository.save(newTask);
  }

  async findAllTasks(): Promise<Task[]> {
    return this.tasksRepository.find({ relations: ['caseFile', 'assignedTo'] });
  }

  async findTaskById(id: number): Promise<Task> {
    const task = await this.tasksRepository.findOne({ where: { id }, relations: ['caseFile', 'assignedTo'] });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    return task;
  }

  async updateTask(id: number, data: UpdateTaskDto): Promise<Task> {
    const task = await this.findTaskById(id);
    this.tasksRepository.merge(task, data);
    return this.tasksRepository.save(task);
  }

  async removeTask(id: number): Promise<void> {
    const result = await this.tasksRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
  }

  async createTaskForCaseFile(caseFileId: number, taskData: CreateTaskDto): Promise<Task> {
    try {
      const caseFile = await this.caseFileRepository.findOne({ where: { id: caseFileId } });
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
      }
      
      const newTask = this.tasksRepository.create({
        ...taskData,
        caseFile: caseFile
      });
      
      return await this.tasksRepository.save(newTask);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to create task for CaseFile ${caseFileId}: ${error.message}`);
    }
  }

  async createMultipleTasksForCaseFile(caseFileId: number, tasksData: CreateTaskDto[]): Promise<Task[]> {
    try {
      const caseFile = await this.caseFileRepository.findOne({ where: { id: caseFileId } });
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
      }

      const tasks = tasksData.map(taskData => 
        this.tasksRepository.create({
          ...taskData,
          caseFile: caseFile
        })
      );

      return await this.tasksRepository.save(tasks);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to create tasks for CaseFile ${caseFileId}: ${error.message}`);
    }
  }

  async assignTaskToUser(taskId: number, userId: number): Promise<Task> {
    try {
      const task = await this.findTaskById(taskId);
      if (!task) {
        throw new NotFoundException(`Task with ID ${taskId} not found`);
      }

      const user = await this.usersRepository.findOne({ 
        where: { id: userId },
        relations: ['role']
      });
      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }

      if (!user.role) {
        console.warn(`User ${userId} has no role assigned but allowing task assignment`);
      }

      task.assignedTo = user;
      return await this.tasksRepository.save(task);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(`Failed to assign task ${taskId} to user ${userId}: ${error.message}`);
    }
  }

  async findTasksByCaseFileId(caseFileId: number): Promise<Task[]> {
    try {
      const caseFile = await this.caseFileRepository.findOne({ where: { id: caseFileId } });
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
      }

      return await this.tasksRepository.find({
        where: { caseFile: { id: caseFileId } },
        relations: ['assignedTo', 'caseFile']
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to find tasks for CaseFile ${caseFileId}: ${error.message}`);
    }
  }

  async findMyTasks(userId: number): Promise<Task[]> {
    return this.tasksRepository.find({
      where: { assignedTo: { id: userId } },
      relations: ['assignedTo', 'caseFile'],
    });
  }

  async assignTaskToUserById(taskId: number, assigningUserId: number, assignToUserId: number): Promise<Task> {
    const task = await this.findTaskById(taskId);
    const assigningUser = await this.usersRepository.findOne({ where: { id: assigningUserId }, relations: ['role'] });
    const assignToUser = await this.usersRepository.findOne({ where: { id: assignToUserId }, relations: ['role'] });

    if (!assigningUser || !assignToUser) {
      throw new NotFoundException('Assigning user or user to assign not found.');
    }
    
    if (assigningUser.role && assignToUser.role && assigningUser.role.accessLevel <= assignToUser.role.accessLevel) {
      throw new ForbiddenException('You do not have permission to assign tasks to this user.');
    }

    const assignedToUser = await this.usersRepository.findOne({ where: { id: assignToUserId } });

    if (!assignedToUser) {
      throw new NotFoundException(`User with ID ${assignToUserId} not found.`);
    }

    task.assignedTo = assignedToUser;
    return this.tasksRepository.save(task);
  }
}
