import { Injectable, NotFoundException, BadRequestException, ForbiddenException, UnauthorizedException, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { InjectRepository } from '@nestjs/typeorm';
import { FindManyOptions, Not, Repository } from 'typeorm';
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
import { EvaluateTaskDto } from './dto/evaluate-task.dto';
import { TaskComments } from '../task-comments/task-comments.entity';
import { TaskTemplate } from '../task-template/task-template.entity';



@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  private readonly STATUS_COMPLETADA = 'Completada';
  private readonly STATUS_CON_COMENTARIOS = 'Con Comentarios';
  private readonly ALLOWED_ROLES = ['Gerente', 'Socio', 'Abogado'];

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
    @InjectRepository(TaskComments)
    private taskCommentRepository: Repository<TaskComments>,
    @InjectRepository(TaskTemplate)
    private taskTemplateRepository: Repository<TaskTemplate>,
  ) { }

  async AssignTaskToSelf(taskId: number, userId: number): Promise<Task> {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: ['role']
    });

    if (!user || !this.ALLOWED_ROLES.includes(user.role?.name)) {
      throw new ForbiddenException('Only Managers, Partners or Lawyers can assign tasks to themselves.');
    }

    return await this.AssignTaskToUser(taskId, userId);
  }

  private async GetDefaultStatus(): Promise<StatusTask> {
    const defaultStatus = await this.statusTaskRepository.findOne({
      where: { name: 'Asignada' }
    });

    if (!defaultStatus) throw new NotFoundException('Estado "Asignada" no encontrado. Ejecute el seed primero.');

    return defaultStatus;
  }

  private async DeliverStatus(): Promise<StatusTask> {
    const reviewStatus = await this.statusTaskRepository.findOne({
      where: { name: 'Entregada' }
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
        'assignedBy',
        'statusTask',
        'priority',
        'documents',
        'documents.file',
        'documents.documentType',
        'documents.uploadedBy',
        'instructions',
        'taskComments',
        'taskComments.user'
      ]
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    if (task.documents && task.documents.length > 0) {
      task.documents.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
    }

    if (task.taskComments && task.taskComments.length > 0) {
      task.taskComments.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
    }

    return task;
  }



  async CreateTaskForCaseFile(caseFileId: number, taskData: CreateTaskDto, creatorId: number, files?: Express.Multer.File[], observations?: string[]): Promise<Task> {
    const caseFile = await this.caseFileRepository.findOne({
      where: { id: caseFileId },
      relations: ['users']
    });
    if (!caseFile) {
      throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
    }

    // Validar que el usuario asignado esté en el expedientedientediente
    if (taskData.assignedToId) {
      const isUserAssignedToCase = caseFile.users?.some(user => user.id === taskData.assignedToId);
      if (!isUserAssignedToCase) {
        throw new ForbiddenException(`El usuario con ID ${taskData.assignedToId} no está asignado al expediente. Solo se pueden asignar tareas a usuarios asignados al expediente.`);
      }
    }

    if (typeof taskData.instructions === 'string') {
      try {
        taskData.instructions = JSON.parse(taskData.instructions);
      } catch (error) {
        taskData.instructions = [];
      }
    }

    const newTaskData: Partial<Task> = {
      title: taskData.title,
      description: taskData.description,
      policiesAndProcedures: taskData.politicasProcedimientos,
      caseFile: { id: caseFileId } as CaseFile,
      assignedBy: { id: taskData.assignedById || creatorId } as User,
      statusTask: await this.GetDefaultStatus(),
      priority: taskData.priorityId ? { id: taskData.priorityId } as Priority : await this.GetDefaultPriority(),
      assignedTo: taskData.assignedToId ? { id: taskData.assignedToId } as User : null,
      dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null
    };
    const savedTask = await this.tasksRepository.save(this.tasksRepository.create(newTaskData));
    if (taskData.instructions && taskData.instructions.length > 0) await this.SaveTaskInstructions(savedTask, taskData.instructions);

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

    // Si se crea desde una plantilla, vincular el documento de políticas si existe
    if (taskData.templateId && !files?.some(f => f.fieldname === 'politicaFile')) {
      const template = await this.taskTemplateRepository.findOne({
        where: { id: taskData.templateId }
      });

      if (template?.policyDocumentLink) {
        let policyDocLink = template.policyDocumentLink;
        if (typeof policyDocLink === 'string') {
          try {
            policyDocLink = JSON.parse(policyDocLink);
          } catch (e) {
            policyDocLink = null;
          }
        }

        if (policyDocLink && policyDocLink.url) {
          this.logger.log(`Intentando vincular política de plantilla. ID Plantilla: ${taskData.templateId}, URL: ${policyDocLink.url}`);

          let targetFile: File | null = null;

          // 1. Intentar encontrar si ya está en la tabla de Files (por si acaso)
          let originalFile = await this.fileRepository.findOne({
            where: { url: policyDocLink.url }
          });

          if (!originalFile && policyDocLink.fileName) {
            originalFile = await this.fileRepository.findOne({
              where: { name: policyDocLink.fileName }
            });
          }

          if (originalFile) {
            this.logger.log(`Archivo de política encontrado en BD: ${originalFile.url}`);
            targetFile = originalFile;
          } else {
            // 2. Si no existe en la BD, es un archivo de 'uploadtemplates/'. Copiarlo a 'uploads/'
            this.logger.log(`Archivo no encontrado en BD. Copiando desde sistema de archivos: ${policyDocLink.url}`);

            if (fs.existsSync(policyDocLink.url)) {
              try {
                const uploadsDir = './uploads';
                const caseFolder = path.join(uploadsDir, String(caseFileId));
                if (!fs.existsSync(caseFolder)) {
                  fs.mkdirSync(caseFolder, { recursive: true });
                }

                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const fileExtension = path.extname(policyDocLink.url);
                const newFileName = `policy-${uniqueSuffix}${fileExtension}`;
                const newFilePath = path.join(caseFolder, newFileName);

                fs.copyFileSync(policyDocLink.url, newFilePath);

                // Registrar en la tabla Files
                const publicUrl = newFilePath.replace(/^\./g, '');
                const stats = fs.statSync(newFilePath);

                targetFile = await this.fileRepository.save(this.fileRepository.create({
                  name: policyDocLink.fileName || path.basename(policyDocLink.url),
                  originalFileName: policyDocLink.fileName || path.basename(policyDocLink.url),
                  mime: this.getContentType(fileExtension),
                  url: publicUrl,
                  weightBytes: stats.size
                }));

                this.logger.log(`Archivo de política copiado y registrado: ${publicUrl}`);
              } catch (copyErr) {
                this.logger.error(`Error al copiar archivo de política: ${copyErr.message}`);
              }
            } else {
              this.logger.warn(`El archivo físico de la política no existe en: ${policyDocLink.url}`);
            }
          }

          if (targetFile) {
            const docType = await this.documentTypeRepository.findOne({ where: { name: 'Políticas y Procedimientos' } });
            if (docType) {
              // Vincular documento a la tarea
              await this.documentRepository.save(this.documentRepository.create({
                caseFile: { id: caseFileId } as any,
                task: savedTask,
                file: targetFile,
                documentType: docType,
                uploadedBy: { id: creatorId } as any,
                observations: 'Vinculado desde plantilla'
              }));

              // 3. Actualizar la columna 'policiesAndProcedures' para visibilidad en DB
              await this.tasksRepository.update(savedTask.id, {
                policiesAndProcedures: `[Archivo: ${targetFile.url}]`
              });

              this.logger.log(`Política vinculada y registrada en columna para tarea ${savedTask.id}`);
            } else {
              this.logger.error('No se encontró el tipo de documento "Políticas y Procedimientos"');
            }
          } else {
            this.logger.warn(`No se pudo procesar el archivo de la política para vincularlo.`);
          }
        }
      }
    }


    // 1. Procesar archivo de políticas si existe
    const politicaFile = files?.find(f => f.fieldname === 'politicaFile');
    if (politicaFile) {
      await this.documentsService.CreateWithType({
        caseFile: caseFile,
        task: savedTask,
        documentTypeName: 'Políticas y Procedimientos',
        observations: 'Archivo de Políticas y Procedimientos',
      }, politicaFile, caseFile.id, creatorId);
    }
    
    // 2. Procesar documentos de apoyo
    const supportFiles = files?.filter(f => f.fieldname === 'documentosApoyo') || [];
    for (let i = 0; i < supportFiles.length; i++) {
      const file = supportFiles[i];
      const observation = observations && observations[i] ? observations[i] : null;
      
      await this.documentsService.CreateWithType({
        caseFile: caseFile,
        task: savedTask,
        documentTypeName: 'Documentos de Apoyo',
        observations: observation,
      }, file, caseFile.id, creatorId);
    }

    return this.FindTaskById(savedTask.id);
  }

  async CreateMultipleTasksForCaseFile(caseFileId: number, tasksData: CreateTaskDto[], creatorId: number): Promise<Task[]> {
    const caseFile = await this.caseFileRepository.findOne({
      where: { id: caseFileId },
      relations: ['users']
    });
    if (!caseFile) {
      throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
    }

    const defaultStatus = await this.GetDefaultStatus();
    const defaultPriority = await this.GetDefaultPriority();

    const tasksToCreate = await Promise.all(tasksData.map(async (taskData) => {
      let priority = defaultPriority;
      if (taskData.priorityId) {
        const foundPriority = await this.priorityRepository.findOne({ where: { id: taskData.priorityId } });
        if (foundPriority) {
          priority = foundPriority;
        }
      }

      let assignedTo: User | undefined;
      if (taskData.assignedToId) {
        // Verificar que el usuario esté asignado al expediente
        const isUserAssignedToCase = caseFile.users?.some(user => user.id === taskData.assignedToId);
        if (!isUserAssignedToCase) {
          throw new ForbiddenException(`El usuario con ID ${taskData.assignedToId} no está asignado al expediente. Solo se pueden asignar tareas a usuarios asignados al expediente.`);
        }

        assignedTo = await this.usersRepository.findOne({ where: { id: taskData.assignedToId } });
        if (!assignedTo) {
          throw new NotFoundException(`User with ID ${taskData.assignedToId} not found`);
        }
      }

      return this.tasksRepository.create({
        title: taskData.title,
        description: taskData.description,
        policiesAndProcedures: null,
        caseFile: caseFile,
        statusTask: defaultStatus,
        priority: priority,
        assignedTo: assignedTo,
        assignedBy: { id: creatorId } as User,
        dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null
      });
    }));

    return await this.tasksRepository.save(tasksToCreate);
  }

  async AssignTaskToUser(taskId: number, userId: number): Promise<Task> {
    try {
      const task = await this.FindTaskById(taskId);
      if (!task) {
        throw new NotFoundException(`Task with ID ${taskId} not found`);
      }

      if (!task.caseFile || !task.caseFile.id) {
        throw new BadRequestException('La tarea debe estar asociada a un expediente para asignar usuarios');
      }

      const user = await this.usersRepository.findOne({
        where: { id: userId },
        relations: ['role']
      });
      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }

      // Verificar que el usuario esté asignado al expediente
      const caseFile = await this.caseFileRepository.findOne({
        where: { id: task.caseFile.id },
        relations: ['users']
      });

      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${task.caseFile.id} not found`);
      }

      const isUserAssignedToCase = caseFile.users?.some(caseUser => caseUser.id === userId);
      if (!isUserAssignedToCase) {
        throw new ForbiddenException(`El usuario con ID ${userId} no está asignado al expediente. Solo se pueden asignar tareas a usuarios asignados al expediente.`);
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

  async FindMyTasks(user: any): Promise<Task[]> {
    const findOptions: FindManyOptions<Task> = {
      relations: ['assignedTo', 'assignedBy', 'caseFile', 'caseFile.authority', 'statusTask', 'priority'],
      where: [
        {
          assignedTo: { id: user.id },
          statusTask: { name: Not('Completada') }
        },
        {
          assignedBy: { id: user.id },
          statusTask: { name: Not('Completada') }
        }
      ],
      order: {
        priority: { order: 'ASC' },
        createdAt: 'DESC'
      },
      take: 10
    };

    return this.tasksRepository.find(findOptions);
  }

  async FindMyTasksWithFilters(user: any, filters: FilterTasksDto): Promise<{ tasks: Task[], total: number, page: number, limit: number }> {
    const queryBuilder = this.tasksRepository.createQueryBuilder('task')
      .leftJoinAndSelect('task.assignedTo', 'assignedTo')
      .leftJoinAndSelect('task.assignedBy', 'assignedBy')
      .leftJoinAndSelect('task.caseFile', 'caseFile')
      .leftJoinAndSelect('caseFile.client', 'client')
      .leftJoinAndSelect('caseFile.authority', 'authority')
      .leftJoinAndSelect('task.statusTask', 'statusTask')
      .leftJoinAndSelect('task.priority', 'priority');

    queryBuilder.where('(task.assignedTo.id = :userId OR task.assignedBy.id = :userId)', { userId: user.id });

    if (filters.excludeCompleted) {
      queryBuilder.andWhere('statusTask.name != :statusName', { statusName: 'Completada' });
    }

    if (filters.search && filters.search.trim()) {
      queryBuilder.andWhere(
        '(LOWER(task.title) LIKE LOWER(:search) OR LOWER(task.description) LIKE LOWER(:search))',
        { search: `%${filters.search.trim()}%` }
      );
    }

    if (filters.priority) {
      queryBuilder.andWhere('priority.name = :priority', { priority: filters.priority });
    }

    if (filters.status) {
      queryBuilder.andWhere('statusTask.name = :status', { status: filters.status });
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

    const sortBy = filters.sortBy;
    const sortOrder = filters.sortOrder || 'DESC';

    const allowedSortFields = ['createdAt', 'updatedAt', 'title', 'dueDate'];

    if (sortBy === 'priority') {
      queryBuilder.orderBy('priority.order', sortOrder);
      queryBuilder.addOrderBy('task.createdAt', 'DESC');
    } else if (sortBy && allowedSortFields.includes(sortBy)) {
      queryBuilder.orderBy(`task.${sortBy}`, sortOrder);
    } else {
      queryBuilder.orderBy('priority.order', 'DESC');
      queryBuilder.addOrderBy('task.createdAt', 'DESC');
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

    if (!task.caseFile || !task.caseFile.id) {
      throw new BadRequestException('La tarea debe estar asociada a un expediente para asignar usuarios');
    }

    const assigningUser = await this.usersRepository.findOne({ where: { id: assigningUserId }, relations: ['role'] });
    const assignToUser = await this.usersRepository.findOne({ where: { id: assignToUserId }, relations: ['role'] });

    if (!assigningUser || !assignToUser) {
      throw new NotFoundException('Assigning user or user to assign not found.');
    }

    if (assigningUser.role && assignToUser.role && assigningUser.role.accessLevel <= assignToUser.role.accessLevel) {
      throw new ForbiddenException('You do not have permission to assign tasks to this user.');
    }

    // Verificar que el usuario esté asignado al expediente
    const caseFile = await this.caseFileRepository.findOne({
      where: { id: task.caseFile.id },
      relations: ['users']
    });

    if (!caseFile) {
      throw new NotFoundException(`CaseFile with ID ${task.caseFile.id} not found`);
    }

    const isUserAssignedToCase = caseFile.users?.some(caseUser => caseUser.id === assignToUserId);
    if (!isUserAssignedToCase) {
      throw new ForbiddenException(`El usuario con ID ${assignToUserId} no está asignado al expediente. Solo se pueden asignar tareas a usuarios asignados al expediente.`);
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
      throw new BadRequestException(`La tarea ${taskId} no está asociada a ningún expediente.`);
    }

    const submittingUser = await this.usersRepository.findOne({
      where: { id: userPayload.id },
      relations: ['role'],
    });

    if (!submittingUser) {
      throw new NotFoundException(`Usuario con ID ${userPayload.id} no encontrado.`);
    }

    const roleName = submittingUser.role?.name;
    const rolesPermitidos = ['Auxiliar Juridico', 'Abogado', 'Gerente', 'Socio'];

    if (!rolesPermitidos.includes(roleName)) {
      throw new ForbiddenException('Tu rol no tiene permisos para realizar entregas en el sistema.');
    }

    const createdDocument = await this.documentsService.CreateWithType(
      {
        caseFile: task.caseFile,
        task: task,
        documentTypeName: 'Tareas',
      },
      file,
      task.caseFile.id,
      userPayload.id
    );

    if (task.documents) task.documents.push(createdDocument);
    else task.documents = [createdDocument];

    const deliverStatus = await this.DeliverStatus();
    task.statusTask = deliverStatus;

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

  async UploadSupportDocument(
    taskId: number,
    file: Express.Multer.File,
    observation: string,
    userPayload: CustomRequest['user']
  ): Promise<Task> {
    const task = await this.FindTaskById(taskId);
    if (!task.caseFile) {
      throw new BadRequestException(`La tarea ${taskId} no está asociada a ningún expediente.`);
    }

    if (task.assignedTo && task.assignedTo.id === userPayload.id) {
      throw new ForbiddenException('El abogado asignado no puede subir documentos de apoyo. Solo los abogados revisores pueden hacerlo.');
    }

    const createdDocument = await this.documentsService.CreateWithType(
      {
        caseFile: task.caseFile,
        task: task,
        documentTypeName: 'Documentos de Apoyo',
        observations: observation || null,
      },
      file,
      task.caseFile.id,
      userPayload.id
    );

    if (task.documents) task.documents.push(createdDocument);
    else task.documents = [createdDocument];

    return this.tasksRepository.save(task);
  }

  async EvaluateTask(id: number, evaluateTaskDto: EvaluateTaskDto, user: any, files: Express.Multer.File[] = []): Promise<Task> {

    const reviewer = await this.usersRepository.findOne({
      where: { id: user.id },
      relations: ['role']
    });

    if (!reviewer || !this.ALLOWED_ROLES.includes(reviewer.role?.name)) {
      throw new ForbiddenException('You do not have permission to review tasks.');
    }

    const task = await this.tasksRepository.findOne({
      where: { id },
      relations: [
        'statusTask',
        'caseFile',
        'assignedBy',
        'caseFile.users',
        'caseFile.users.roleMapping',
        'caseFile.users.roleMapping.role',
      ],
    });

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    if (!task.caseFile) {
      throw new BadRequestException(`La tarea ${id} no está asociada a ningún expediente.`);
    }

    const oldStatusName = task.statusTask?.name;
    const newStatus = await this.statusTaskRepository.findOne({
      where: { id: evaluateTaskDto.statusTaskId }
    });
    if (!newStatus) {
      throw new BadRequestException(`StatusTask with ID ${evaluateTaskDto.statusTaskId} not found`);
    }
    const newStatusName = newStatus.name;

    if (evaluateTaskDto.comments && evaluateTaskDto.comments.trim() !== '') {
      const newComment = this.taskCommentRepository.create({
        comment: evaluateTaskDto.comments,
        taskId: id,
        user: { id: user.id } as User
      });
      await this.taskCommentRepository.save(newComment);
    }

    task.statusTask = newStatus;
    await this.tasksRepository.update(id, { statusTask: newStatus });

    if (files && files.length > 0) {
      const uploadedByUserId = task.assignedBy?.id;
      if (!uploadedByUserId) {
        throw new BadRequestException('No se puede subir archivos de corrección: la tarea no tiene un usuario asignador.');
      }

      for (const file of files) {
        await this.documentsService.CreateWithType(
          {
            caseFile: task.caseFile,
            task: task,
            documentTypeName: 'Correcciones Hechas Por Encargado/a',
            observations: `Corrección subida por ${task.assignedBy?.firstName || ''} ${task.assignedBy?.lastName || ''}`,
          },
          file,
          task.caseFile.id,
          uploadedByUserId
        );
      }
    }

    let notificationReason: string | null = null;

    if (newStatusName && newStatusName !== oldStatusName) {
      if (newStatusName === this.STATUS_COMPLETADA) {
        notificationReason = `La tarea "${task.title}" ha sido marcada como: ${newStatusName}.`;
      } else if (newStatusName === this.STATUS_CON_COMENTARIOS) {
        notificationReason = `La tarea "${task.title}" tiene nuevos comentarios.`;
      }
    }

    if (notificationReason) {
      const recipientIds = new Set<number>();

      if (task.caseFile && task.caseFile.users) {
        for (const caseUser of task.caseFile.users) {
          const roleName = caseUser.roleMapping?.role?.name;

          if (roleName === 'Abogado' || roleName === 'Auxiliar jurídico') {
            recipientIds.add(caseUser.id);
          }
        }
      }

      recipientIds.delete(user.id);

      for (const userId of recipientIds) {
        try {
          await this.alertsService.CreateNotification({
            userId: userId,
            taskId: task.id,
            caseFileId: task.caseFile?.id,
            reason: notificationReason,
          });
        } catch (error) {
          this.logger.error(`Error al crear notificación para el usuario ${userId}: ${error.message}`, error.stack);
        }
      }
    }

    return this.FindTaskById(id);
  }

  private getContentType(extension: string): string {
    const contentTypes: { [key: string]: string } = {
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.txt': 'text/plain',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif'
    };
    return contentTypes[extension.toLowerCase()] || 'application/octet-stream';
  }
}

