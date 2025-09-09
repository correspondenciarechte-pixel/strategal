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
  CreateTask(@Body() createTaskDto: CreateTaskDto): Promise<Task> {
    return this.tasksService.CreateTask(createTaskDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all tasks' })
  @ApiResponse({ status: 200, description: 'Tasks retrieved successfully' })
  GetAllTasks(): Promise<Task[]> {
    return this.tasksService.FindAllTasks();
  }

  @Get('My-Tasks')
  @ApiOperation({ summary: 'Get my assigned tasks' })
  @ApiResponse({ status: 200, description: 'My tasks retrieved successfully' })
  @UseGuards(JwtAuthGuard)
  async GetMyAssignedTasks(@Req() request: CustomRequest): Promise<Task[]> {
    const userId = request.user?.id;
    if (!userId) {
      throw new Error('User not authenticated.');
    }
    return this.tasksService.FindMyTasks(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task by ID' })
  @ApiParam({ name: 'id', description: 'ID of the task' })
  @ApiResponse({ status: 200, description: 'Task retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  GetTaskById(@Param('id') id: string): Promise<Task> {
    return this.tasksService.FindTaskById(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task' })
  @ApiParam({ name: 'id', description: 'ID of the task to update' })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  UpdateTask(@Param('id') id: string, @Body() updateTaskDto: UpdateTaskDto): Promise<Task> {
    return this.tasksService.UpdateTask(+id, updateTaskDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a task' })
  @ApiParam({ name: 'id', description: 'ID of the task to delete' })
  @ApiResponse({ status: 204, description: 'Task deleted successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  DeleteTask(@Param('id') id: string): Promise<void> {
    return this.tasksService.RemoveTask(+id);
  }

  @Patch(':id/assign/:assignToUserId')
  @ApiOperation({ summary: 'Assign a task to a user with permission validation' })
  @ApiParam({ name: 'id', description: 'ID of the task to assign' })
  @ApiParam({ name: 'assignToUserId', description: 'ID of the user to assign the task to' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully' })
  @ApiResponse({ status: 404, description: 'Task or user not found' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @UseGuards(JwtAuthGuard)
  async AssignTaskToUser(
    @Param('id', ParseIntPipe) id: number,
    @Param('assignToUserId', ParseIntPipe) assignToUserId: number,
    @Req() request: CustomRequest,
  ): Promise<Task> {
    const assigningUserId = request.user?.id;
    if (!assigningUserId) {
      throw new Error('User not authenticated.');
    }
    return this.tasksService.AssignTaskToUserById(id, assigningUserId, assignToUserId);
  }

  @Post('case-file/:CaseFileId')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a task for a specific case file' })
  @ApiParam({ name: 'CaseFileId', description: 'Case file ID' })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  @ApiResponse({ status: 404, description: 'Case file not found' })
  @UseGuards(JwtAuthGuard)
  async CreateTaskForCaseFile(
    @Param('CaseFileId', ParseIntPipe) caseFileId: number,
    @Body() createTaskDto: CreateTaskDto,
  ) {
    return this.tasksService.CreateTaskForCaseFile(caseFileId, createTaskDto);
  }

  @Post('case-file/:CaseFileId/multiple')
  @ApiOperation({ summary: 'Create multiple tasks for a specific case file' })
  @ApiParam({ name: 'CaseFileId', description: 'Case file ID' })
  @ApiResponse({ status: 201, description: 'Tasks created successfully' })
  @ApiResponse({ status: 404, description: 'Case file not found' })
  @UseGuards(JwtAuthGuard)
  async CreateMultipleTasksForCaseFile(
    @Param('CaseFileId', ParseIntPipe) caseFileId: number,
    @Body() createMultipleTasksDto: CreateMultipleTasksDto,
  ) {
    return this.tasksService.CreateMultipleTasksForCaseFile(caseFileId, createMultipleTasksDto.tasks);
  }

  @Patch(':TaskId/assign/:userId')
  @ApiOperation({ summary: 'Simple task assignment (legacy endpoint)' })
  @ApiParam({ name: 'TaskId', description: 'ID of the task to assign' })
  @ApiParam({ name: 'userId', description: 'ID of the user to assign the task to' })
  @ApiResponse({ status: 200, description: 'Task assigned successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  AssignTaskToUserLegacy(
    @Param('TaskId') taskId: string,
    @Param('userId') userId: string
  ): Promise<Task> {
    return this.tasksService.AssignTaskToUser(+taskId, +userId);
  }

  @Get('case-file/:CaseFileId')
  @ApiOperation({ summary: 'Get all tasks for a specific case file' })
  @ApiParam({ name: 'CaseFileId', description: 'Case file ID' })
  @ApiResponse({ status: 200, description: 'Tasks retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Case file not found' })
  @UseGuards(JwtAuthGuard)
  async GetTasksForCaseFile(@Param('CaseFileId', ParseIntPipe) caseFileId: number) {
    return this.tasksService.FindTasksByCaseFileId(caseFileId);
  }
}