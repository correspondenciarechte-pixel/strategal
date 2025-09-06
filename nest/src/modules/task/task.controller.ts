import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, UseGuards, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../user-access-tokens/jwt.guard';
import { TasksService } from './task.service';
import { Task } from './task.entity';
import { CreateTaskDto, CreateMultipleTasksDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@ApiTags('tasks')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new task' })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  create(@Body() createTaskDto: CreateTaskDto): Promise<Task> {
    return this.tasksService.create(createTaskDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all tasks' })
  @ApiResponse({ status: 200, description: 'Tasks retrieved successfully' })
  findAll(): Promise<Task[]> {
    return this.tasksService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task by ID' })
  @ApiParam({ name: 'id', description: 'ID of the task' })
  @ApiResponse({ status: 200, description: 'Task retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  findOne(@Param('id') id: string): Promise<Task> {
    return this.tasksService.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task' })
  @ApiParam({ name: 'id', description: 'ID of the task to update' })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  update(@Param('id') id: string, @Body() updateTaskDto: UpdateTaskDto): Promise<Task> {
    return this.tasksService.update(+id, updateTaskDto);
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
  @ApiParam({ name: 'caseFileId', description: 'Case file ID' })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  @ApiResponse({ status: 404, description: 'Case file not found' })
  @UseGuards(JwtAuthGuard)
  async createTaskForCaseFile(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Body() createTaskDto: CreateTaskDto,
  ) {
    return this.tasksService.createForCaseFile(caseFileId, createTaskDto);
  }

  @Post('case-file/:caseFileId/multiple')
  @ApiOperation({ summary: 'Create multiple tasks for a specific case file' })
  @ApiParam({ name: 'caseFileId', description: 'Case file ID' })
  @ApiResponse({ status: 201, description: 'Tasks created successfully' })
  @ApiResponse({ status: 404, description: 'Case file not found' })
  @UseGuards(JwtAuthGuard)
  async createMultipleTasksForCaseFile(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Body() createMultipleTasksDto: CreateMultipleTasksDto,
  ) {
    return this.tasksService.createMultipleTasksForCaseFile(caseFileId, createMultipleTasksDto.tasks);
  }

  @Patch(':taskId/assign/:userId')
  @ApiOperation({ summary: 'Assign a task to a user' })
  @ApiParam({ name: 'taskId', description: 'ID of the task to assign' })
  @ApiParam({ name: 'userId', description: 'ID of the user to assign the task to' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  assignTaskToUser(
    @Param('taskId') taskId: string,
    @Param('userId') userId: string
  ): Promise<Task> {
    return this.tasksService.assignToUser(+taskId, +userId);
  }

  @Get('case-file/:caseFileId')
  @ApiOperation({ summary: 'Get all tasks for a specific case file' })
  @ApiParam({ name: 'caseFileId', description: 'Case file ID' })
  @ApiResponse({ status: 200, description: 'Tasks retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Case file not found' })
  @UseGuards(JwtAuthGuard)
  async getTasksByCaseFile(@Param('caseFileId', ParseIntPipe) caseFileId: number) {
    return this.tasksService.findTasksByCaseFileId(caseFileId);
  }
}