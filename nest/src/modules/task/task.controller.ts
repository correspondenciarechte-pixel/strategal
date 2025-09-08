import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, UseGuards, ParseIntPipe, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../user-access-tokens/jwt.guard';
import { TasksService } from './task.service';
import { Task } from './task.entity';
import { CreateTaskDto, CreateMultipleTasksDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';

@ApiTags('tasks')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new task' })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  create(@Body() createTaskDto: CreateTaskDto): Promise<Task> {
    return this.tasksService.createTask(createTaskDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all tasks' })
  @ApiResponse({ status: 200, description: 'Tasks retrieved successfully' })
  findAll(): Promise<Task[]> {
    return this.tasksService.findAllTasks();
  }

  @Get('my-tasks')
  @ApiOperation({ summary: 'Get my assigned tasks' })
  @ApiResponse({ status: 200, description: 'My tasks retrieved successfully' })
  @UseGuards(JwtAuthGuard)
  async getMyTasks(@Req() request: CustomRequest): Promise<Task[]> {
    const userId = request.user?.id;
    if (!userId) {
      throw new Error('User not authenticated.');
    }
    return this.tasksService.findMyTasks(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task by ID' })
  @ApiParam({ name: 'id', description: 'ID of the task' })
  @ApiResponse({ status: 200, description: 'Task retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  findOne(@Param('id') id: string): Promise<Task> {
    return this.tasksService.findTaskById(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task' })
  @ApiParam({ name: 'id', description: 'ID of the task to update' })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  update(@Param('id') id: string, @Body() updateTaskDto: UpdateTaskDto): Promise<Task> {
    return this.tasksService.updateTask(+id, updateTaskDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a task' })
  @ApiParam({ name: 'id', description: 'ID of the task to delete' })
  @ApiResponse({ status: 204, description: 'Task deleted successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  remove(@Param('id') id: string): Promise<void> {
    return this.tasksService.removeTask(+id);
  }

  @Patch(':id/assign/:assignToUserId')
  @ApiOperation({ summary: 'Assign a task to a user with permission validation' })
  @ApiParam({ name: 'id', description: 'ID of the task to assign' })
  @ApiParam({ name: 'assignToUserId', description: 'ID of the user to assign the task to' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully' })
  @ApiResponse({ status: 404, description: 'Task or user not found' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @UseGuards(JwtAuthGuard)
  async assignTask(
    @Param('id', ParseIntPipe) id: number,
    @Param('assignToUserId', ParseIntPipe) assignToUserId: number,
    @Req() request: CustomRequest,
  ): Promise<Task> {
    const assigningUserId = request.user?.id;
    if (!assigningUserId) {
      throw new Error('User not authenticated.');
    }
    return this.tasksService.assignTaskToUserById(id, assigningUserId, assignToUserId);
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
    return this.tasksService.createTaskForCaseFile(caseFileId, createTaskDto);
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
  @ApiOperation({ summary: 'Simple task assignment (legacy endpoint)' })
  @ApiParam({ name: 'taskId', description: 'ID of the task to assign' })
  @ApiParam({ name: 'userId', description: 'ID of the user to assign the task to' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  assignTaskToUser(
    @Param('taskId') taskId: string,
    @Param('userId') userId: string
  ): Promise<Task> {
    return this.tasksService.assignTaskToUser(+taskId, +userId);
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