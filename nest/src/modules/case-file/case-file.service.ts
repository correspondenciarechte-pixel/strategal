import { Inject, forwardRef } from '@nestjs/common';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CaseFile } from './case-file.entity';
import { CreateCaseFileDto } from './dto/case-file.dto';
import { User } from '../users/users.entity';
import { PayloadDto } from '../user-access-tokens/dto/payload.dto';
import { FilesService } from '../file/file.service';
import { DocumentsService } from '../document/document.service';
import { CaseFileRequirement } from './case-file-requirement.entity';
import { Task } from '../task/task.entity';
import { StatusTask } from '../status-task/status-task.entity';
import { Alert } from '../alert/alert.entity';
import { Subject } from '../subject/subject.entity';
import { Authority } from '../authority/authority.entity';
import { CreateCaseFileRequestDto } from './dto/create-case-file-request.dto';
import { ClientsService } from '../client/client.service';
import { Client } from '../client/client.entity';

export interface CaseFileFilters {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  subjectId?: number;
}

export interface PaginatedCaseFileResponse {
  cases: CaseFile[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class CaseFilesService {
  constructor(
    @InjectRepository(CaseFile)
    private caseFilesRepository: Repository<CaseFile>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private filesService: FilesService,
    private documentsService: DocumentsService,
    @InjectRepository(CaseFileRequirement)
    private caseFileRequirementRepo: Repository<CaseFileRequirement>,
    @InjectRepository(Task)
    private taskRepository: Repository<Task>,
    @InjectRepository(StatusTask)
    private statusTaskRepository: Repository<StatusTask>,
    @InjectRepository(Alert)
    private alertRepository: Repository<Alert>,
    @InjectRepository(Subject)
    private subjectRepository: Repository<Subject>,
    @InjectRepository(Authority)
    private authorityRepository: Repository<Authority>,

    @Inject(forwardRef(() => ClientsService))
    private clientsService: ClientsService,

  ) {}

  

  private async GetUserOrFail(id: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['role', 'roleMapping', 'roleMapping.role'],
    });
    if (!user) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    return user;
  }

  private CheckUserRoles(user: User) {
    const rolesAutorizados = ['Gerente', 'Socio', 'SuperAdmin', 'Admin', 'Abogado'];
    const userRoleName = user.role?.name || user.roleMapping?.principalType;
    if (!rolesAutorizados.includes(userRoleName)) {
      throw new ForbiddenException('No tienes autorización para crear expedientes.');
    }
  }

  async FindOrCreateCasefile(
    caseFileData: CreateCaseFileDto,
    userPayload: PayloadDto,
  ): Promise<{ caseFile: CaseFile; created: boolean }> {

    const loggedUser = await this.GetUserOrFail(userPayload.id);
    this.CheckUserRoles(loggedUser);

  const existingCaseFile = await this.caseFilesRepository.findOne({
    where: { caseNumber: caseFileData.caseNumber },
  });

    if (existingCaseFile) {
      return { caseFile: existingCaseFile, created: false };
    }

    const { clientId, newClient } = caseFileData;
    let clientToAssign: Client;

    if (newClient) {
      try {
        clientToAssign = await this.clientsService.Create(newClient);
      } catch (error) {
        throw new BadRequestException(`No se pudo crear el nuevo cliente: ${error.message}`);
      }
    } else if (clientId) {
      clientToAssign = await this.clientsService.FindOne(clientId);
    } else {
      throw new BadRequestException('Se debe proporcionar un "clientId" existente o los datos de un "newClient".');
    }

    let subject: Subject | undefined;
    if (caseFileData.subjectId) {
      subject = await this.subjectRepository.findOne({ where: { id: caseFileData.subjectId }, relations: ['authorities'] });
      if (!subject) throw new NotFoundException(`Subject con ID ${caseFileData.subjectId} no encontrado`);
    }

    let authority: Authority | undefined;
    if (caseFileData.authorityId) {
      authority = await this.authorityRepository.findOne({ where: { id: caseFileData.authorityId } });
      if (!authority) throw new NotFoundException(`Authority con ID ${caseFileData.authorityId} no encontrada`);
    }

    const newCaseFile = this.caseFilesRepository.create({
      ...caseFileData,
      subject: subject,
      authority: authority,
      client: clientToAssign,
    });

    let usersToAssign: User[] = [];
    if (caseFileData.userId?.length) {
      usersToAssign = await this.userRepository.find({
        where: { id: In(caseFileData.userId) },
        relations: ['role', 'roleMapping', 'roleMapping.role']
      });
    } else {
      usersToAssign.push(loggedUser);
    }

    newCaseFile.users = usersToAssign;
    if (!newCaseFile.caseStatus) newCaseFile.caseStatus = 'activo';
    if (!newCaseFile.statusColor) newCaseFile.statusColor = 'green';

    const savedCaseFile = await this.caseFilesRepository.save(newCaseFile);


    for (const user of usersToAssign) {
      const alert = this.alertRepository.create({
        userId: user.id,
        caseFileId: savedCaseFile.id,
        reason: `Se te ha asignado el expediente ${savedCaseFile.caseNumber}`,
        generationDate: new Date(),
        isHandled: false,
      });
      await this.alertRepository.save(alert);
    }

    return { caseFile: savedCaseFile, created: true };
  }

  async AssignCaseFile(id: number, assigneeIds: number[]): Promise<CaseFile> {
    const caseFile = await this.caseFilesRepository.findOne({ where: { id } });
    if (!caseFile) throw new NotFoundException(`Expediente con ID ${id} no encontrado.`);
    
    if (!assigneeIds || assigneeIds.length === 0) {
      throw new BadRequestException('Debe proporcionar al menos un ID de usuario para asignar.');
    }

    const assigneeUsers = await this.userRepository.find({
      where: { id: In(assigneeIds) },
      relations: ['role', 'roleMapping', 'roleMapping.role']
    });

    if (assigneeUsers.length !== assigneeIds.length) {
      throw new NotFoundException(`Uno o más IDs de usuario no fueron encontrados.`);
    }

    caseFile.users = assigneeUsers;
    caseFile.lastUpdateDate = new Date();
    return this.caseFilesRepository.save(caseFile);
  }


  async GetCasesCountByUser(userId: number): Promise<number> {
    return this.caseFilesRepository
      .createQueryBuilder('caseFile')
      .innerJoin('caseFile.users', 'user')
      .where('user.id = :userId', { userId })
      .getCount();
  }

  async GetPendingTasksCountByUser(userId: number): Promise<number> {
    return this.taskRepository
      .createQueryBuilder('task')
      .innerJoin('task.statusTask', 'statusTask')
      .where('task.assignedTo = :userId', { userId })
      .andWhere('statusTask.name IN (:...statuses)', { statuses: ['Asignada', 'En revisión'] })
      .getCount();
  }
 
  async GetDashboardCounts(userId: number): Promise<{ totalCases: number; pendingTasks: number }> {
    const [totalCases, pendingTasks] = await Promise.all([
      this.GetCasesCountByUser(userId),
      this.GetPendingTasksCountByUser(userId)
    ]);

    return { totalCases, pendingTasks };
  }

  async GetCaseBySearch(searchTerm: string): Promise<CaseFile[]> {
    try {
      const cases = await this.caseFilesRepository
      .createQueryBuilder('caseFile')
      .select([
        'caseFile.id',
        'caseFile.caseNumber',
        'caseFile.currentStage',
        'caseFile.location',
        'caseFile.caseStatus',
        'caseFile.filingDate',
        'caseFile.lastUpdateDate',
        'caseFile.statusColor',
        'caseFile.observations'
      ])
      .where('LOWER(caseFile.caseNumber) LIKE LOWER(:searchTerm)', { searchTerm: `%${searchTerm}%` })
      .orderBy('caseFile.caseNumber', 'ASC')
      .limit(10) 
      .getMany();
      
      return cases;
    } catch (error) {
      throw new Error(`Error al buscar casos: ${error.message}`);
    }
  }

   ValidateUser(user: any): void {
    if (!user?.id) {
      throw new UnauthorizedException('Usuario no autenticado');
    }
  }

   MapToCreateCaseFileDto(request: CreateCaseFileRequestDto): CreateCaseFileDto {
    return {
      caseNumber: request.caseNumber,
      location: request.location || '',
      filingDate: request.filingDate ? new Date(request.filingDate) : undefined,
      observations: request.observations || '',
      subjectId: request.subjectId,
      authorityId: request.authorityId,
      userId: request.userId,
      clientId: request.clientId,
      newClient: request.newClient
    };
  }

   ProcessFiles(files: Express.Multer.File[] = []): any {
    const requirementFiles = files.filter(f => f.originalname.includes('requisito'));
    const supportFiles = files.filter(f => !f.originalname.includes('requisito'));

    return {
      requirementFiles,
      supportFiles
    };
  }

   BuildSuccessResponse(result: any): any {
    return {
      success: true,
      statusCode: 201,
      message: result.created 
        ? 'Expediente creado exitosamente' 
        : 'Expediente existente actualizado',
      created: result.created,
      data: {
        id: result.caseFile.id,
        caseNumber: result.caseFile.caseNumber,
      },
      timestamp: new Date().toISOString()
    };
  }

   HandleControllerError(error: any): never {
    if (error instanceof BadRequestException || 
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException ||
        error instanceof NotFoundException) {
      throw error;
    }
    
    throw new BadRequestException(`Error interno del servidor: ${error.message}`);
  }

  async FindOne(id: number): Promise<CaseFile> {
  const caseFile = await this.caseFilesRepository.findOne({ 
    where: { id }
  });
  
  if (!caseFile) {
    throw new NotFoundException(`Caso con ID ${id} no encontrado`);
  }
  
  return caseFile;
}

  /**
   * Obtiene el resumen de materias y autoridades con conteo de casos y tareas pendientes por usuario
   * @param userId ID del usuario para filtrar los datos
   * @returns Array de materias con sus autoridades y estadísticas filtradas por usuario
   */
  async GetSubjectsAndAuthoritiesSummary(userId: number): Promise<any[]> {
    try {
      const subjects = await this.subjectRepository.find({
        relations: ['authorities'],
        order: { name: 'ASC' }
      });

      const result = [];

      for (const subject of subjects) {
        const userCasesCount = await this.caseFilesRepository
          .createQueryBuilder('caseFile')
          .innerJoin('caseFile.users', 'user')
          .where('caseFile.subjectId = :subjectId', { subjectId: subject.id })
          .andWhere('user.id = :userId', { userId })
          .getCount();

        const pendingTasksCount = await this.taskRepository
          .createQueryBuilder('task')
          .innerJoin('task.caseFile', 'caseFile')
          .innerJoin('caseFile.users', 'user')
          .innerJoin('task.statusTask', 'statusTask')
          .where('caseFile.subjectId = :subjectId', { subjectId: subject.id })
          .andWhere('user.id = :userId', { userId })
          .andWhere('task.assignedToId = :userId', { userId })
          .andWhere('statusTask.id IN (:...statusIds)', { statusIds: [1, 4] })
          .getCount();

        const authoritiesWithStats = [];
        
        if (subject.authorities && subject.authorities.length > 0) {
          for (const authority of subject.authorities) {
            const authorityCasesCount = await this.caseFilesRepository
              .createQueryBuilder('caseFile')
              .innerJoin('caseFile.users', 'user')
              .where('caseFile.authorityId = :authorityId', { authorityId: authority.id })
              .andWhere('user.id = :userId', { userId })
              .getCount();

            const authorityPendingTasks = await this.taskRepository
              .createQueryBuilder('task')
              .innerJoin('task.caseFile', 'caseFile')
              .innerJoin('caseFile.users', 'user')
              .innerJoin('task.statusTask', 'statusTask')
              .where('caseFile.authorityId = :authorityId', { authorityId: authority.id })
              .andWhere('user.id = :userId', { userId })
              .andWhere('task.assignedToId = :userId', { userId })
              .andWhere('statusTask.id IN (:...statusIds)', { statusIds: [1, 4] })
              .getCount();

            authoritiesWithStats.push({
              id: authority.id,
              name: authority.name,
              type: authority.type,
              casesCount: authorityCasesCount,
              pendingTasksCount: authorityPendingTasks
            });
          }
        }

        result.push({
          id: subject.id,
          name: subject.name,
          totalCases: userCasesCount,
          pendingTasksCount,
          authorities: authoritiesWithStats
        });
      }

      return result;
    } catch (error) {
      throw new Error(`Error al obtener resumen de materias y autoridades: ${error.message}`);
    }
  }


  async GetAllCases(limit: number = 100): Promise<CaseFile[]> {
  try {
    const cases = await this.caseFilesRepository
      .createQueryBuilder('caseFile')
      .select([
        'caseFile.id',
        'caseFile.caseNumber',
        'caseFile.location',
        'caseFile.observations',
        'caseFile.currentStage',
        'caseFile.caseStatus',
        'caseFile.filingDate',
        'caseFile.lastUpdateDate',
        'caseFile.statusColor'
      ])
      .orderBy('caseFile.caseNumber', 'DESC')  
      .limit(limit)
      .getMany();
    
    return cases;
  } catch (error) {
    throw new Error(`Error al obtener todos los casos: ${error.message}`);
  }
}



      /// seguimiento de expedientes con paginación, búsqueda y filtros ///
  async GetAllCasesPaginated(filters: CaseFileFilters): Promise<PaginatedCaseFileResponse> {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const skip = (page - 1) * limit;
      const sortBy = filters.sortBy || 'caseNumber';
      const sortOrder = filters.sortOrder || 'DESC';

      const queryBuilder = this.caseFilesRepository
        .createQueryBuilder('caseFile')
        .leftJoinAndSelect('caseFile.subject', 'subject')
        .select([
          'caseFile.id',
          'caseFile.caseNumber',
          'caseFile.location',
          'caseFile.observations',
          'caseFile.currentStage',
          'caseFile.caseStatus',
          'caseFile.filingDate',
          'caseFile.lastUpdateDate',
          'caseFile.statusColor',
          'subject.id',        
          'subject.name'
        ]);

      if (filters.search && filters.search.trim()) {
        queryBuilder.andWhere(
          'LOWER(caseFile.caseNumber) LIKE LOWER(:search)',
          { search: `%${filters.search.trim()}%` }
        );
      }

      if (filters.subjectId) {
        queryBuilder.andWhere('caseFile.subjectId = :subjectId', { 
          subjectId: filters.subjectId 
        });
      }

      const total = await queryBuilder.getCount();

      const cases = await queryBuilder
        .orderBy(`caseFile.${sortBy}`, sortOrder)
        .skip(skip)
        .take(limit)
        .getMany();

      return {
        cases,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      throw new Error(`Error al obtener casos paginados: ${error.message}`);
    }
  }


  async SearchCasesPaginated(
    searchTerm: string, 
    filters: CaseFileFilters
  ): Promise<PaginatedCaseFileResponse> {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const skip = (page - 1) * limit;
      const sortBy = filters.sortBy || 'caseNumber';
      const sortOrder = filters.sortOrder || 'ASC';

      const queryBuilder = this.caseFilesRepository
        .createQueryBuilder('caseFile')
        .leftJoinAndSelect('caseFile.subject', 'subject') 
        .select([
          'caseFile.id',
          'caseFile.caseNumber',
          'caseFile.location',
          'caseFile.observations',
          'caseFile.currentStage',
          'caseFile.caseStatus',
          'caseFile.filingDate',
          'caseFile.lastUpdateDate',
          'caseFile.statusColor',
          'subject.id',        
          'subject.name'
        ])
        .where('LOWER(caseFile.caseNumber) LIKE LOWER(:searchTerm)', { 
          searchTerm: `%${searchTerm}%` 
        });

      if (filters.subjectId) {
        queryBuilder.andWhere('caseFile.subjectId = :subjectId', { 
          subjectId: filters.subjectId 
        });
      }

      const total = await queryBuilder.getCount();

      const cases = await queryBuilder
        .orderBy(`caseFile.${sortBy}`, sortOrder)
        .skip(skip)
        .take(limit)
        .getMany();

      return {
        cases,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error) {
      throw new Error(`Error al buscar casos paginados: ${error.message}`);
    }
  }

  async GetCaseFileHistory(caseFileId: number, opts?: { q?: string; order?: 'chronological' | 'alphabetical' }) {
    const caseFile = await this.caseFilesRepository.findOne({
      where: { id: caseFileId },
      relations: [
        'documents',
        'documents.task',
        'documents.file',
        'documents.uploadedBy',
        'documents.documentType',
        'documents.task.assignedBy',
        'documents.task.assignedTo',
        'documents.task.priority'
      ]
    });

    if (!caseFile) throw new NotFoundException(`Caso con ID ${caseFileId} no encontrado`);

    const historyByTask = new Map();
    
    if (caseFile.documents && caseFile.documents.length > 0) {
      for (const document of caseFile.documents) {
        if (document.file) {
          const taskId = document.task?.id || 'no-task';
          const uploadedBy = document.uploadedBy ? `${document.uploadedBy.firstName} ${document.uploadedBy.lastName}` : 'Sistema';
          
          if (!historyByTask.has(taskId)) {
            const taskInfo = document.task ? {
              id: document.task.id,
              title: document.task.title,
              assignedBy: document.task.assignedBy ? `${document.task.assignedBy.firstName} ${document.task.assignedBy.lastName}` : 'Sistema',
              assignedTo: document.task.assignedTo ? `${document.task.assignedTo.firstName} ${document.task.assignedTo.lastName}` : null
            } : null;

            historyByTask.set(taskId, {
              task: taskInfo,
              documents: [],
              createdAt: document.createdAt
            });
          }
          
          const taskEntry = historyByTask.get(taskId);
          taskEntry.documents.push({
            id: document.id,
            createdAt: document.createdAt,
            file: {...document.file,
              documentType: document.documentType?.name,
            },
          });
          
          if (new Date(document.createdAt) > new Date(taskEntry.createdAt)) {
            taskEntry.createdAt = document.createdAt;
          }
        }
      }
    }

    let historyItems = Array.from(historyByTask.values());
    const q = (opts?.q || '').trim().toLowerCase();
    if (q) {
      historyItems = historyItems.filter(item => {
        const taskTitle = item.task?.title?.toLowerCase() || '';
        const assignedBy = item.task?.assignedBy?.toLowerCase() || '';
        const anyFileMatch = (item.documents || []).some(d => d.file && (d.file.originalFileName || d.file.name || '').toLowerCase().includes(q));
        return taskTitle.includes(q) || assignedBy.includes(q) || anyFileMatch;
      });
    }

    if ((opts?.order || 'chronological') === 'alphabetical') {
      historyItems.sort((a, b) => {
        const aTitle = a.task?.title || '';
        const bTitle = b.task?.title || '';
        return aTitle.localeCompare(bTitle, 'es', { sensitivity: 'base' });
      });
    } else {
      historyItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return {
      caseFile: {
        id: caseFile.id,
        caseNumber: caseFile.caseNumber,
        location: caseFile.location,
        observations: caseFile.observations,
        currentStage: caseFile.currentStage,
        caseStatus: caseFile.caseStatus
      },
      history: historyItems
    };
  }

  async GetAllSubjects(): Promise<Subject[]> {
    try {
      return await this.subjectRepository.find({
        order: { name: 'ASC' }
      });
    } catch (error) {
      throw new Error(`Error al obtener materias: ${error.message}`);
    }
  }


}
