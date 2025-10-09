import { Injectable, NotFoundException, BadRequestException, ForbiddenException, UnauthorizedException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './task.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';
import { StatusTask } from '../status-task/status-task.entity';
import { Priority } from '../priority/priority.entity';
import { File } from '../file/file.entity';
import { Instructions } from '../instructions/instructions.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { FilterTasksDto, DateFilter } from './dto/filter-tasks.dto';
import { FilesService } from '../file/file.service';
import { Document } from '../document/document.entity';
import { DocumentType } from '../document-type/document-type.entity';
import { DocumentsService } from '../document/document.service';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';
import { AlertsService } from '../alert/alert.service';
import { NotificationMessages } from '../alert/constants/notification-messages.constants';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);
  
  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    @InjectRepository(CaseFile)
    private caseFileRepository: Repository<CaseFile>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(StatusTask)
    private statusTaskRepository: Repository<StatusTask>,
    @InjectRepository(DocumentType)
    private documentTypeRepository: Repository<DocumentType>,
    private readonly documentsService: DocumentsService,
    private readonly filesService: FilesService,
    @InjectRepository(Priority)
    private priorityRepository: Repository<Priority>,
    @InjectRepository(Document)
    private documentRepository: Repository<Document>,
    @InjectRepository(File)
    private fileRepository: Repository<File>,
    @InjectRepository(Instructions)
    private instructionsRepository: Repository<Instructions>,
    private readonly alertsService: AlertsService,
  ) {}

  private async GetDefaultStatus(): Promise<StatusTask> {
    const defaultStatus = await this.statusTaskRepository.findOne({
      where: { name: 'Asignada' }
    });
    
    if (!defaultStatus) throw new NotFoundException('Estado "Asignada" no encontrado. Ejecute el seed primero.');
    
    return defaultStatus;
  }

  private async GetReviewStatus(): Promise<StatusTask> {
    const reviewStatus = await this.statusTaskRepository.findOne({
      where: { name: 'En Revisión' }
    });
    
    if (!reviewStatus) throw new NotFoundException('Estado "En Revisión" no encontrado. Ejecute el seed primero.');
    
    return reviewStatus;
  }

  private async GetDefaultPriority(): Promise<Priority> {
    const defaultPriority = await this.priorityRepository.findOne({
      where: { name: 'Media' }
    });
    
    if (!defaultPriority) throw new NotFoundException('Prioridad "Media" no encontrada. Ejecute el seed primero.');
    
    return defaultPriority;
  }

  private async GetPriorityByName(priorityName: string): Promise<Priority | null> {
    return await this.priorityRepository.findOne({
      where: { name: priorityName }
    });
  }

  /**
   * Guarda las instrucciones de una tarea en la base de datos
   * @param task - Tarea a la que se vincularán las instrucciones
   * @param instructions - Array de instrucciones a guardar
   * @returns Promise<void>
   */
  private async SaveTaskInstructions(task: Task, instructions: any[]): Promise<void> {
    try {
      const instructionsPromises = instructions.map(async (instruction) => {
        const instructionData = {
          title: instruction.title,
          description: instruction.description,
          order: instruction.order,
          isActive: true,
          task: task
        };
        
        const newInstruction = this.instructionsRepository.create(instructionData);
        return this.instructionsRepository.save(newInstruction);
      });
      
      await Promise.all(instructionsPromises);
    } catch (error) {
      this.logger.error(`Error guardando instructions para la tarea ${task.id}: ${error.message}`, error.stack);
    }
  }

  async FindTaskById(id: number): Promise<Task> {
    const task = await this.tasksRepository.findOne({ 
      where: { id }, 
      relations: [
        'caseFile', 
        'caseFile.documents',
        'caseFile.authority',
        'assignedTo', 
        'caseFile.client', 
        'documents', 
        'documents.files', 
        'requirements',
        'statusTask',
        'priority',
        'assignedBy',
        'instructions',
      ] 
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    return task;
  }

  

  async CreateTaskForCaseFile(caseFileId: number, taskData: CreateTaskDto, files?: Express.Multer.File[]): Promise<Task> {
    try {
      const caseFile = await this.caseFileRepository.findOne({ where: { id: caseFileId } });
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
      }

      let priority: Priority | undefined;
      if (taskData.priorityId) priority = await this.priorityRepository.findOne({ where: { id: taskData.priorityId } });
      else priority = await this.GetDefaultPriority();
    

      let assignedTo: User | undefined;
      if (taskData.assignedToId) {
        assignedTo = await this.usersRepository.findOne({ where: { id: taskData.assignedToId } });
        if (!assignedTo) throw new NotFoundException(`User with ID ${taskData.assignedToId} not found`);
      }

      let assignedBy: User | undefined;
      if (taskData.assignedById) {
        assignedBy = await this.usersRepository.findOne({ where: { id: taskData.assignedById } });
        if (!assignedBy) throw new NotFoundException(`User with ID ${taskData.assignedById} not found`);
      }
      
      const newTask = this.tasksRepository.create({
        title: taskData.title,
        description: taskData.description,
        policiesAndProcedures: taskData.politicasProcedimientos || null,
        caseFile: caseFile,
        statusTask: await this.GetDefaultStatus(),
        priority: priority,
        assignedTo: assignedTo,
        assignedBy: assignedBy, 
        dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null
      });
      
      const savedTask = await this.tasksRepository.save(newTask);

      if (savedTask.assignedTo) {
        try {
          await this.alertsService.CreateNotification({
            userId: savedTask.assignedTo.id,
            taskId: savedTask.id,
            caseFileId: caseFileId,
            reason: NotificationMessages.TASK_ASSIGNED(savedTask.title)
          });
        } catch (error) {
          this.logger.error(`Error creating notification for task assignment: ${error.message}`, error.stack);
        }
      }

      if (taskData.instructions && taskData.instructions.length > 0)  await this.SaveTaskInstructions(savedTask, taskData.instructions);

      if (files && files.length > 0) {
        try {
          for (const file of files) {
            const documentData = {
              type: 'Documento de Apoyo',
              category: 'Tarea',
              isDelivered: false,
              observations: `Archivo subido para la tarea ${savedTask.id}`,
              caseFile: caseFile,
              task: savedTask,
              documentTypeName: 'Documento de Apoyo',
            };

            const created = await this.documentsService.CreateWithType(documentData, file, caseFile.caseNumber);

            if (savedTask.documents) savedTask.documents.push(created);
            else savedTask.documents = [created];
          }
        } catch (error) {
          throw new BadRequestException(`Error procesando archivos para la tarea ${savedTask.id}: ${error.message}`);
        }
      }

      return savedTask;
    } catch (error) {
        throw new BadRequestException(`Failed to create task for CaseFile ${caseFileId}: ${error.message}`);
    }
}

  async CreateMultipleTasksForCaseFile(caseFileId: number, tasksData: CreateTaskDto[]): Promise<Task[]> {
    try {
      const caseFile = await this.caseFileRepository.findOne({ where: { id: caseFileId } });
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
      }

      const defaultStatus = await this.GetDefaultStatus();
      const defaultPriority = await this.GetDefaultPriority();

      const tasks = await Promise.all(tasksData.map(async (taskData) => {
        let priority = defaultPriority;
        if (taskData.priorityId) {
          const foundPriority = await this.priorityRepository.findOne({ where: { id: taskData.priorityId } });
          if (foundPriority) {
            priority = foundPriority;
          }
        }

        let assignedTo: User | undefined;
        let assignedBy: User | undefined;

        if (taskData.assignedToId) {
          assignedTo = await this.usersRepository.findOne({ where: { id: taskData.assignedToId } });
          if (!assignedTo) throw new NotFoundException(`User with ID ${taskData.assignedToId} not found`);
        }

        if (taskData.assignedById) {
          assignedBy = await this.usersRepository.findOne({ where: { id: taskData.assignedById } });
        }

        return this.tasksRepository.create({
          title: taskData.title,
          description: taskData.description,
          policiesAndProcedures: null,
          caseFile: caseFile,
          statusTask: defaultStatus,
          priority: priority,
          assignedTo: assignedTo,
          assignedBy: assignedBy,
          dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null
        });
      }));

      return await this.tasksRepository.save(tasks);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to create tasks for CaseFile ${caseFileId}: ${error.message}`);
    }
  }

  async AssignTaskToUser(taskId: number, userId: number): Promise<Task> {
    try {
      const task = await this.FindTaskById(taskId);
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

      try {
        await this.alertsService.CreateNotification({
          userId: user.id,
          taskId: task.id,
          caseFileId: task.caseFile?.id,
          reason: NotificationMessages.TASK_ASSIGNED(task.title)
        });
      } catch (error) {
        this.logger.error(`Error creating notification for task assignment: ${error.message}`, error.stack);
      }

      return await this.tasksRepository.save(task);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      throw new BadRequestException(`Failed to assign task ${taskId} to user ${userId}: ${error.message}`);
    }
  }

  async FindTasksByCaseFileId(caseFileId: number): Promise<Task[]> {
    try {
      const caseFile = await this.caseFileRepository.findOne({ where: { id: caseFileId } });
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
      }

      return await this.tasksRepository.find({
        where: { caseFile: { id: caseFileId } },
        relations: ['assignedTo', 'caseFile', 'statusTask']
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to find tasks for CaseFile ${caseFileId}: ${error.message}`);
    }
  }

  async FindMyTasks(userId: number): Promise<Task[]> {
    const tasks = await this.tasksRepository.find({
      where: { assignedTo: { id: userId } },
      relations: ['assignedTo', 'assignedBy', 'caseFile', 'caseFile.authority', 'statusTask', 'priority'],
    });
    return tasks;
  }

  async FindMyTasksWithFilters(userId: number, filters: FilterTasksDto): Promise<{ tasks: Task[], total: number, page: number, limit: number }> {
    const queryBuilder = this.tasksRepository.createQueryBuilder('task')
      .leftJoinAndSelect('task.assignedTo', 'assignedTo')
      .leftJoinAndSelect('task.assignedBy', 'assignedBy')
      .leftJoinAndSelect('task.caseFile', 'caseFile')
      .leftJoinAndSelect('caseFile.client', 'client')
      .leftJoinAndSelect('caseFile.authority', 'authority')
      .leftJoinAndSelect('task.statusTask', 'statusTask')
      .leftJoinAndSelect('task.priority', 'priority')
      .where('task.assignedTo = :userId', { userId });

    if (filters.search && filters.search.trim()) {
      queryBuilder.andWhere(
        '(LOWER(task.title) LIKE LOWER(:search) OR LOWER(task.description) LIKE LOWER(:search) OR LOWER(caseFile.module) LIKE LOWER(:search) OR LOWER(client.name) LIKE LOWER(:search))',
        { search: `%${filters.search.trim()}%` }
      );
    }

    if (filters.priority) {
      queryBuilder.andWhere('priority.name = :priority', { priority: filters.priority });
    }

    if (filters.status) {
      queryBuilder.andWhere('task.status = :status', { status: filters.status });
    }


    if (filters.clientName) {
      queryBuilder.andWhere('LOWER(client.name) LIKE LOWER(:clientName)', { clientName: `%${filters.clientName}%` });
    }

    if (filters.dateFilter) {
      const now = new Date();
      let startDate: Date;

      switch (filters.dateFilter) {
        case DateFilter.WEEK:
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case DateFilter.LAST_15_DAYS:
          startDate = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
          break;
        case DateFilter.MONTH:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        case DateFilter.ALL_TIME:
        default:
          startDate = null;
          break;
      }

      if (startDate) {
        queryBuilder.andWhere('task.createdAt >= :startDate', { startDate });
      }
    }

    if (filters.startDate) {
      queryBuilder.andWhere('task.createdAt >= :customStartDate', { customStartDate: filters.startDate });
    }

    if (filters.endDate) {
      queryBuilder.andWhere('task.createdAt <= :customEndDate', { customEndDate: filters.endDate });
    }

    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = filters.sortOrder || 'DESC';

    const allowedSortFields = ['createdAt', 'updatedAt', 'title', 'priority', 'dueDate'];
    if (allowedSortFields.includes(sortBy)) {
      queryBuilder.orderBy(`task.${sortBy}`, sortOrder);
    } else {
      queryBuilder.orderBy('task.createdAt', 'DESC');
    }

    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const offset = (page - 1) * limit;

    queryBuilder.skip(offset).take(limit);

    const [tasks, total] = await queryBuilder.getManyAndCount();

    return {
      tasks,
      total,
      page,
      limit
    };
  }

  async AssignTaskToUserById(taskId: number, assigningUserId: number, assignToUserId: number): Promise<Task> {
    const task = await this.FindTaskById(taskId);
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

    try {
      await this.alertsService.CreateNotification({
        userId: assignedToUser.id,
        taskId: task.id,
        caseFileId: task.caseFile?.id,
        reason: NotificationMessages.TASK_ASSIGNED(task.title)
      });
    } catch (error) {
      this.logger.error(`Error creating notification for task assignment: ${error.message}`, error.stack);
    }

    return this.tasksRepository.save(task);
  }

  async UploadDocumentAndReview(
    taskId: number,
    file: Express.Multer.File,
    userPayload: CustomRequest['user']
  ): Promise<Task> {

    const task = await this.FindTaskById(taskId);
    if (!task.caseFile) {
      throw new BadRequestException(`La tarea ${taskId} no está asociada a ningún caso.`);
    }

    const createdDocument = await this.documentsService.CreateWithType(
      {
        caseFile: task.caseFile,
        task: task,
        type: 'Documento de Tarea',
        category: 'Tarea',
        observations: file.originalname,
        documentTypeName: 'Documento de Tarea',
      },
      file,
      task.caseFile.caseNumber,
    );

    if (task.documents) task.documents.push(createdDocument);
    else task.documents = [createdDocument];

    const reviewStatus = await this.GetReviewStatus();
    task.statusTask = reviewStatus;

    if (task.assignedBy) {
      try {
        await this.alertsService.CreateNotification({
          userId: task.assignedBy.id,
          taskId: task.id,
          caseFileId: task.caseFile?.id,
          reason: NotificationMessages.TASK_SENT_TO_REVIEW(task.title)
        });
      } catch (error) {
        this.logger.error(`Error creating notification for task review: ${error.message}`, error.stack);
      }
    }
    
    return this.tasksRepository.save(task);
  }

}
