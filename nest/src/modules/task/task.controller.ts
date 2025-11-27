import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, UseGuards, ParseIntPipe, Req, Query, UseInterceptors, UploadedFiles, UploadedFile, UnauthorizedException, UsePipes, ValidationPipe, BadRequestException, PipeTransform, ArgumentMetadata, Injectable, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiConsumes, ApiBearerAuth } from '@nestjs/swagger';
import { AnyFilesInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../user-access-tokens/jwt.guard';
import { TasksService } from './task.service';
import { Task } from './task.entity';
import { CreateMultipleTasksDto } from './dto/create-task.dto';
import { FilterTasksDto } from './dto/filter-tasks.dto';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';
import { FileInterceptor } from '@nestjs/platform-express/multer/interceptors/file.interceptor';
import { RoleGuard } from 'src/auth/decorators/guards/roles.guard';
import { Role } from 'src/auth/role.decorator';
import { User } from '../users/users.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateTaskDto } from './dto/create-task.dto';
import { EvaluateTaskDto } from './dto/evaluate-task.dto';

@Injectable()
class NoValidationPipe implements PipeTransform {
  transform(value: any, metadata: ArgumentMetadata) {
    return value;
  }
}

@ApiTags('tasks')
@ApiBearerAuth() 
@Controller('tasks')
export class TasksController {
  private readonly logger = new Logger(TasksController.name);
  
  constructor(private readonly tasksService: TasksService) {}


  @Post(':id/UploadAndReview')
  @ApiOperation({ summary: 'Upload a document for a task and send it for review' })
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'id', description: 'ID of the task' })
  @ApiResponse({ status: 200, description: 'Document uploaded and task sent for review successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden resource' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Role('Abogado', 'Auxiliar jurídico')
  @UseInterceptors(FileInterceptor('file'))
  async UploadAndReview(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Req() request: CustomRequest,
  ) {
    return this.tasksService.UploadDocumentAndReview(id, file, request.user);
  }

  @Post(':id/UploadSupportDocument')
  @ApiOperation({ summary: 'Upload a support document for a task with observation (only for reviewing lawyers)' })
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'id', description: 'ID of the task' })
  @ApiResponse({ status: 200, description: 'Support document uploaded successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden resource - Only reviewing lawyers can upload support documents' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @UseGuards(JwtAuthGuard, RoleGuard)
  @Role('Gerente', 'Abogado')
  @UseInterceptors(FileInterceptor('file'))
  async UploadSupportDocument(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Req() request: CustomRequest,
  ) {
    const observation = (request.body as any)?.observation || '';
    return this.tasksService.UploadSupportDocument(id, file, observation, request.user);
  }

    @Patch(':id/evaluate')
    @UseGuards(JwtAuthGuard)
    @UseInterceptors(AnyFilesInterceptor())
    @UsePipes(new NoValidationPipe())
    @ApiConsumes('multipart/form-data', 'application/json')
    @ApiOperation({ summary: 'Evaluate a task' })
    @ApiResponse({ status: 200, description: 'Task evaluated successfully' })
    @ApiResponse({ status: 400, description: 'Bad request - invalid data' })
    EvaluateTask(
      @Param('id', ParseIntPipe) id: number,
      @UploadedFiles() files: Express.Multer.File[],
      @Req() request: CustomRequest,
    ) {
      try {
        // AnyFilesInterceptor parsea todos los campos del formulario en request.body
        // Filtrar solo los archivos reales de todos los campos parseados
        const allFiles = files || [];
        const actualFiles = allFiles.filter(file => file && file.fieldname && file.buffer);
        
        // Obtener el body que multer parseó (todos los campos del formulario)
        const body = request.body || {};
        const contentType = request.get('content-type') || '';
        
        // Log para diagnóstico completo
        this.logger.warn(`[EVALUATE TASK ${id}] Content-Type: ${contentType}, Body keys: ${Object.keys(body).join(', ')}, Body: ${JSON.stringify(body)}, All files count: ${allFiles?.length || 0}, Actual files: ${actualFiles.length}`);
        
        // Obtener statusTaskId del body parseado por multer
        const statusTaskIdValue = body.statusTaskId;
        
        if (statusTaskIdValue === undefined || statusTaskIdValue === null || statusTaskIdValue === '') {
          this.logger.error(`[EVALUATE TASK ${id}] statusTaskId is missing. Full body: ${JSON.stringify(body)}, Body keys: ${Object.keys(body).join(', ')}, Raw body type: ${typeof request.body}`);
          throw new BadRequestException('statusTaskId is required. Please check that the form data is being sent correctly.');
        }
        
        let statusTaskId: number;
        
        // Convertir a número si viene como string (común en multipart/form-data)
        if (typeof statusTaskIdValue === 'string') {
          const parsed = parseInt(statusTaskIdValue, 10);
          if (isNaN(parsed)) {
            this.logger.error(`Task ${id} evaluation failed: statusTaskId is not a valid number. Received: ${statusTaskIdValue}`);
            throw new BadRequestException(`statusTaskId must be a valid number, received: ${statusTaskIdValue}`);
          }
          statusTaskId = parsed;
        } else if (typeof statusTaskIdValue === 'number') {
          statusTaskId = statusTaskIdValue;
        } else {
          this.logger.error(`Task ${id} evaluation failed: statusTaskId has invalid type. Received type: ${typeof statusTaskIdValue}, value: ${statusTaskIdValue}`);
          throw new BadRequestException(`statusTaskId must be a valid number, received type: ${typeof statusTaskIdValue}`);
        }
        
        if (statusTaskId < 1 || !Number.isInteger(statusTaskId)) {
          throw new BadRequestException('statusTaskId must be a positive integer greater than 0');
        }
        
        // Obtener comentarios del body
        const comments = body.comments || '';
        const commentsValue = typeof comments === 'string' ? comments.trim() : undefined;
        
        const evaluateTaskDto: EvaluateTaskDto = {
          statusTaskId,
          comments: commentsValue || undefined
        };
        
        this.logger.log(`[EVALUATE TASK ${id}] Procesando evaluación: statusTaskId=${statusTaskId}, comments=${commentsValue ? 'presente' : 'vacío'}, files=${actualFiles.length}`);
        
        return this.tasksService.EvaluateTask(id, evaluateTaskDto, request.user, actualFiles);
      } catch (error) {
        if (error instanceof BadRequestException) {
          throw error;
        }
        this.logger.error(`Error evaluating task ${id}: ${error.message}`, error.stack);
        throw new BadRequestException(`Error evaluating task: ${error.message}`);
      }
    }


  @Get('MyTasks')
  @ApiOperation({ summary: 'Get my assigned tasks' })
  @ApiResponse({ status: 200, description: 'My tasks retrieved successfully' })
  @UseGuards(JwtAuthGuard)
  async GetMyTasks(@Req() request: CustomRequest): Promise<Task[]> {
    const userId = request.user?.id;
    if (!userId) {
      throw new Error('User not authenticated.');
    }
    return this.tasksService.FindMyTasks(userId);
  }

  

  @Get('MyTasks/filtered')
  @ApiOperation({ summary: 'Get my assigned tasks with filters and pagination' })
  @ApiResponse({ 
    status: 200, 
    description: 'Filtered tasks retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        tasks: { type: 'array', items: { $ref: '#/components/schemas/Task' } },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' }
      }
    }
  })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search in title, description, module or client name' })
  @ApiQuery({ name: 'priority', required: false, enum: ['Baja', 'Media', 'Alta', 'Urgente'], description: 'Filter by priority' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'in_progress', 'completed', 'cancelled'], description: 'Filter by status' })
  @ApiQuery({ name: 'dateFilter', required: false, enum: ['week', 'month', 'last_15_days', 'all_time'], description: 'Filter by date range' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Custom start date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'Custom end date (ISO format)' })
  @ApiQuery({ name: 'module', required: false, type: String, description: 'Filter by case module' })
  @ApiQuery({ name: 'clientName', required: false, type: String, description: 'Filter by client name' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'sortBy', required: false, type: String, description: 'Sort by field (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'], description: 'Sort order (default: DESC)' })
  @UseGuards(JwtAuthGuard)
  async GetMyTasksFiltered(
    @Req() request: CustomRequest,
    @Query() filters: FilterTasksDto
  ) {

    if (!request.user?.id) {
      throw new UnauthorizedException('User not authenticated or user ID is missing.');
    }
    
    return this.tasksService.FindMyTasksWithFilters(request.user, filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a task by ID' })
  @ApiParam({ name: 'id', description: 'ID of the task' })
  @ApiResponse({ status: 200, description: 'Task retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  GetTaskById(@Param('id') id: string): Promise<Task> {
    return this.tasksService.FindTaskById(+id);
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

  @Post('case-file/:caseFileId')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(AnyFilesInterceptor())
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a task for a specific case file' })
  @ApiConsumes('multipart/form-data')
  async CreateTaskForCaseFile(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Body() createTaskDto: CreateTaskDto,
    @Req() request: CustomRequest,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.tasksService.CreateTaskForCaseFile(
      caseFileId,
      createTaskDto,
      request.user.id,
      files,
      (createTaskDto as any).documentosApoyoObservations
    );
  }

  @Post('case-file/:caseFileId/multiple')
  @UseGuards(JwtAuthGuard)
  async CreateMultipleTasksForCaseFile(
      @Param('caseFileId', ParseIntPipe) caseFileId: number,
      @Body() createMultipleTasksDto: CreateMultipleTasksDto,
      @Req() request: CustomRequest,
  ) {
      return this.tasksService.CreateMultipleTasksForCaseFile(caseFileId, createMultipleTasksDto.tasks, request.user.id);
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