import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { TasksService } from './task.service';
import { Task } from './task.entity';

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

  @Post('case-file/:caseFileId')
  @HttpCode(HttpStatus.CREATED)
  createTaskForCaseFile(
    @Param('caseFileId') caseFileId: string, 
    @Body() taskData: Partial<Task>
  ): Promise<Task> {
    return this.tasksService.createForCaseFile(+caseFileId, taskData);
  }

  @Patch(':taskId/assign/:userId')
  assignTaskToUser(
    @Param('taskId') taskId: string,
    @Param('userId') userId: string
  ): Promise<Task> {
    return this.tasksService.assignToUser(+taskId, +userId);
  }

  @Get('case-file/:caseFileId')
  getTasksByCaseFile(@Param('caseFileId') caseFileId: string): Promise<Task[]> {
    return this.tasksService.findByCaseFile(+caseFileId);
  }
}