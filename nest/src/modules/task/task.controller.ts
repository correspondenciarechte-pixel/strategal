import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { TasksService } from './task.service';
import { Task } from './task.entity';
import { CreateTaskDto } from './dto/create-task.dto';

@ApiTags('tasks')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new task' })
  @ApiResponse({ status: 201, description: 'Task created successfully', type: Task })
  create(@Body() data: CreateTaskDto): Promise<Task> {
    return this.tasksService.create(data);
  }

  @Get()
  @ApiOperation({ summary: 'Get all tasks' })
  @ApiResponse({ status: 200, description: 'Tasks retrieved successfully', type: [Task] })
  findAll(): Promise<Task[]> {
    return this.tasksService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task by ID' })
  @ApiParam({ name: 'id', description: 'ID of the task' })
  @ApiResponse({ status: 200, description: 'Task retrieved successfully', type: Task })
  @ApiResponse({ status: 404, description: 'Task not found' })
  findOne(@Param('id') id: string): Promise<Task> {
    return this.tasksService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task' })
  @ApiParam({ name: 'id', description: 'ID of the task to update' })
  @ApiResponse({ status: 200, description: 'Task updated successfully', type: Task })
  @ApiResponse({ status: 404, description: 'Task not found' })
  update(@Param('id') id: string, @Body() data: Partial<Task>): Promise<Task> {
    return this.tasksService.update(+id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a task' })
  @ApiParam({ name: 'id', description: 'ID of the task to delete' })
  @ApiResponse({ status: 204, description: 'Task deleted successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  remove(@Param('id') id: string): Promise<void> {
    return this.tasksService.remove(+id);
  }

  @Post('case-file/:caseFileId')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a task for a specific case file' })
  @ApiParam({ name: 'caseFileId', description: 'ID of the case file' })
  @ApiResponse({ status: 201, description: 'Task created successfully', type: Task })
  @ApiResponse({ status: 404, description: 'Case file not found' })
  createTaskForCaseFile(
    @Param('caseFileId') caseFileId: string, 
    @Body() taskData: CreateTaskDto
  ): Promise<Task> {
    return this.tasksService.createForCaseFile(+caseFileId, taskData);
  }

  @Patch(':taskId/assign/:userId')
  @ApiOperation({ summary: 'Assign a task to a user' })
  @ApiParam({ name: 'taskId', description: 'ID of the task to assign' })
  @ApiParam({ name: 'userId', description: 'ID of the user to assign the task to' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully', type: Task })
  @ApiResponse({ status: 404, description: 'Task not found' })
  assignTaskToUser(
    @Param('taskId') taskId: string,
    @Param('userId') userId: string
  ): Promise<Task> {
    return this.tasksService.assignToUser(+taskId, +userId);
  }

  @Get('case-file/:caseFileId')
  @ApiOperation({ summary: 'Get all tasks for a specific case file' })
  @ApiParam({ name: 'caseFileId', description: 'ID of the case file' })
  @ApiResponse({ status: 200, description: 'Tasks retrieved successfully', type: [Task] })
  getTasksByCaseFile(@Param('caseFileId') caseFileId: string): Promise<Task[]> {
    return this.tasksService.findByCaseFile(+caseFileId);
  }
}