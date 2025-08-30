import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Req, ParseIntPipe } from '@nestjs/common';
import { TasksService } from './task.service';
import { Task } from './task.entity';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() data: Partial<Task>): Promise<Task> {
    return this.tasksService.create(data);
  }

  @Get()
  findAll(): Promise<Task[]> {
    return this.tasksService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Task> {
    return this.tasksService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: Partial<Task>): Promise<Task> {
    return this.tasksService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): Promise<void> {
    return this.tasksService.remove(+id);
  }

  @Get('my-tasks')
  async getMyTasks(@Req() request: CustomRequest): Promise<Task[]> {
    const userId = request.user?.id;
    
    if (!userId) {
      throw new Error('User not authenticated.'); 
    }

    return this.tasksService.findMyTasks(userId);
  }

  @Patch(':id/assign/:assignToUserId')
  async assignTask(
    @Param('id', ParseIntPipe) id: number,
    @Param('assignToUserId', ParseIntPipe) assignToUserId: number,
    @Req() request: CustomRequest,
  ): Promise<Task> {
    const assigningUserId = request.user?.id;
    if (!assigningUserId) {
      throw new Error('User not authenticated.');
    }
    return this.tasksService.assignTask(id, assigningUserId, assignToUserId);
  }
}