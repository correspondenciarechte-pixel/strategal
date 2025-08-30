import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './task.entity';
import { User } from '../users/users.entity';
import { RolesService } from '../role/role.service';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private readonly rolesService: RolesService,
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

  async findMyTasks(userId: number): Promise<Task[]> {
    return this.tasksRepository.find({
      where: { assignedTo: { id: userId } },
      relations: ['assignedTo', 'caseFile'],
    });
  }

  async assignTask(taskId: number, assigningUserId: number, assignToUserId: number): Promise<Task> {
    const task = await this.findOne(taskId);
    const assigningUser = await this.usersRepository.findOne({ where: { id: assigningUserId }, relations: ['role'] });
    const assignToUser = await this.usersRepository.findOne({ where: { id: assignToUserId }, relations: ['role'] });

    if (!assigningUser || !assignToUser) {
      throw new NotFoundException('Assigning user or user to assign not found.');
    }
    
    if (assigningUser.role.accessLevel <= assignToUser.role.accessLevel) {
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
