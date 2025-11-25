import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CaseFile } from './case-file.entity';
import { TrackingValueType } from '../TrackingCaseFile/entities/tracking-case-file.entity';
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
import { Client } from '../client/client.entity';
import { TrackingCaseFile } from '../TrackingCaseFile/entities/tracking-case-file.entity';
import { SubWorkflowTrackingCaseFile } from '../sub-workflow-tracking-case-file/entities/sub-workflow-tracking-case-file.entity';
import { Document } from '../document/document.entity';
import { File } from '../file/file.entity';
import { Instructions } from '../instructions/instructions.entity';
import { TaskComments } from '../task-comments/task-comments.entity';
import { Room } from '../rooms/room.entity';

export interface CaseFileFilters {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  authorityId?: number;
  subjectId?: number;
  isDirectAppeal?: boolean | null;
  roomId?: number;
  isOverdue?: boolean | null;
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
    @InjectRepository(Client)
    private clientRepository: Repository<Client>,
    @InjectRepository(TrackingCaseFile)
    private trackingRepository: Repository<TrackingCaseFile>,
    @InjectRepository(SubWorkflowTrackingCaseFile)
    private subWorkflowTrackingCaseFileRepository: Repository<SubWorkflowTrackingCaseFile>,
    @InjectRepository(Document)
    private documentsRepository: Repository<Document>,
    @InjectRepository(File)
    private filesRepository: Repository<File>,
    @InjectRepository(Instructions)
    private instructionsRepository: Repository<Instructions>,
    @InjectRepository(TaskComments)
    private taskCommentsRepository: Repository<TaskComments>,
    @InjectRepository(Room)
    private roomRepository: Repository<Room>,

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

    const normalizedCaseNumber = caseFileData.caseNumber?.trim() || undefined;

    if (normalizedCaseNumber) {
      const existingCaseFile = await this.caseFilesRepository.findOne({
        where: { caseNumber: normalizedCaseNumber },
      });

      if (existingCaseFile) {
        return { caseFile: existingCaseFile, created: false };
      }
      caseFileData.caseNumber = normalizedCaseNumber;
    } else {
      caseFileData.caseNumber = undefined;
    }

    const { clientId, newClient } = caseFileData;
    let clientToAssign: Client;

    if (newClient) {
      try {
        clientToAssign =  this.clientRepository.create(newClient);
        await this.clientRepository.save(clientToAssign);
      } catch (error) {
        throw new BadRequestException(`No se pudo crear el nuevo cliente: ${error.message}`);
      }
    } else if (clientId) {
      clientToAssign = await this.clientRepository.findOne({ where: { id: clientId } });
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

    const isAmparo = subject?.name?.toLowerCase() === 'amparo';
    
    const newCaseFile = this.caseFilesRepository.create({
      ...caseFileData,
      subject: subject,
      authority: authority,
      client: clientToAssign,
      isDirectAppeal: isAmparo ? (caseFileData.isDirectAppeal ?? null) : null,
    });

    let usersToAssign: User[] = [];
    if (!caseFileData.userId || !caseFileData.userId.length) {
      throw new BadRequestException('Debe asignar al menos un usuario al expediente.');
    }
    
    usersToAssign = await this.userRepository.find({
      where: { id: In(caseFileData.userId) },
      relations: ['role', 'roleMapping', 'roleMapping.role']
    });

    if (usersToAssign.length === 0) {
      throw new BadRequestException('No se encontraron usuarios válidos con los IDs proporcionados.');
    }

    newCaseFile.users = usersToAssign;
    if (!newCaseFile.caseStatus) newCaseFile.caseStatus = 'activo';
    if (!newCaseFile.statusColor) newCaseFile.statusColor = 'green';

    if (caseFileData.roomId) {
      newCaseFile.room = { id: caseFileData.roomId } as any;
    }

    const savedCaseFile = await this.caseFilesRepository.save(newCaseFile);

    if (isAmparo && caseFileData.isDirectAppeal && caseFileData.sourceCaseNumber) {
      try {
        await this.CopyDocumentsFromSourceCase(caseFileData.sourceCaseNumber, savedCaseFile.id);
      } catch (error) {
        throw new BadRequestException(`No se pudieron copiar los documentos: ${error.message}`);
      }
    }


    for (const user of usersToAssign) {
      const alert = this.alertRepository.create({
        userId: user.id,
        caseFileId: savedCaseFile.id,
        reason: `Se te ha asignado el expediente ${savedCaseFile.caseNumber || savedCaseFile.id}`,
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
    const assignedTasksCount = await this.taskRepository
      .createQueryBuilder('task')
      .innerJoin('task.statusTask', 'statusTask')
      .where('task.assignedToId = :userId', { userId })
      .andWhere('statusTask.name IN (:...statuses)', { statuses: ['Asignada', 'En revisión'] })
      .getCount();

    const tasksToReviewCount = await this.taskRepository
      .createQueryBuilder('task')
      .innerJoin('task.statusTask', 'statusTask')
      .where('task.assignedById = :userId', { userId })
      .andWhere('statusTask.name IN (:...reviewStatuses)', { reviewStatuses: ['En revisión', 'Entregada'] })
      .getCount();

    return assignedTasksCount + tasksToReviewCount;
  }
 
  async GetDashboardCounts(userId: number): Promise<{ totalCases: number; pendingTasks: number; overdueCases: number }> {
    const [totalCases, pendingTasks, overdueCases] = await Promise.all([
      this.GetCasesCountByUser(userId),
      this.GetPendingTasksCountByUser(userId),
      this.GetOverdueCasesCountByUser(userId)
    ]);

    return { totalCases, pendingTasks, overdueCases };
  }

  async GetOverdueCasesCountByUser(userId: number): Promise<number> {
    return this.caseFilesRepository
      .createQueryBuilder('caseFile')
      .innerJoin('caseFile.users', 'user')
      .where('user.id = :userId', { userId })
      .andWhere('caseFile.isOverdue = :isOverdue', { isOverdue: true })
      .getCount();
  }

  async GetCaseBySearch(searchTerm: string): Promise<CaseFile[]> {
    try {
      const trimmedSearch = searchTerm.trim();
      const isNumeric = /^\d+$/.test(trimmedSearch);
      
      const queryBuilder = this.caseFilesRepository
        .createQueryBuilder('caseFile')
        .leftJoinAndSelect('caseFile.client', 'client')
        .select([
          'caseFile.id',
          'caseFile.caseNumber',
          'caseFile.currentStage',
          'caseFile.location',
          'caseFile.caseStatus',
          'caseFile.lastUpdateDate',
          'caseFile.statusColor',
          'caseFile.observations',
          'client.id',
          'client.name'
        ]);

      // Si es numérico, buscar por ID
      if (isNumeric) {
        queryBuilder.where('caseFile.id = :id', { id: parseInt(trimmedSearch, 10) });
      } else {
        // Buscar por caseNumber o nombre de cliente
        queryBuilder.where(
          '(LOWER(caseFile.caseNumber) LIKE LOWER(:searchTerm) OR LOWER(client.name) LIKE LOWER(:searchTerm))',
          { searchTerm: `%${trimmedSearch}%` }
        );
      }

      const cases = await queryBuilder
        .orderBy('caseFile.caseNumber', 'ASC')
        .limit(10) 
        .getMany();
      
      return cases;
    } catch (error) {
      throw new Error(`Error al buscar casos: ${error.message}`);
    }
  }

  async GetAmparoCaseBySearch(searchTerm: string): Promise<CaseFile[]> {
    try {
      const trimmedSearch = searchTerm.trim();
      const isNumeric = /^\d+$/.test(trimmedSearch);
      
      const queryBuilder = this.caseFilesRepository
        .createQueryBuilder('caseFile')
        .leftJoinAndSelect('caseFile.subject', 'subject')
        .leftJoinAndSelect('caseFile.client', 'client')
        .select([
          'caseFile.id',
          'caseFile.caseNumber',
          'caseFile.currentStage',
          'caseFile.location',
          'caseFile.caseStatus',
          'caseFile.lastUpdateDate',
          'caseFile.statusColor',
          'caseFile.observations',
          'client.id',
          'client.name'
        ])
        .where('LOWER(subject.name) = LOWER(:amparoName)', { amparoName: 'AMPARO' });

      // Si es numérico, buscar por ID
      if (isNumeric) {
        queryBuilder.andWhere('caseFile.id = :id', { id: parseInt(trimmedSearch, 10) });
      } else {
        // Buscar por caseNumber o nombre de cliente
        queryBuilder.andWhere(
          '(LOWER(caseFile.caseNumber) LIKE LOWER(:searchTerm) OR LOWER(client.name) LIKE LOWER(:searchTerm))',
          { searchTerm: `%${trimmedSearch}%` }
        );
      }

      const cases = await queryBuilder
        .orderBy('caseFile.caseNumber', 'ASC')
        .limit(10)
        .getMany();
      
      return cases;
    } catch (error) {
      throw new Error(`Error al buscar casos de amparo: ${error.message}`);
    }
  }

   ValidateUser(user: any): void {
    if (!user?.id) {
      throw new UnauthorizedException('Usuario no autenticado');
    }
  }

  MapToCreateCaseFileDto(request: CreateCaseFileRequestDto): CreateCaseFileDto {
    return {
      caseNumber: request.caseNumber?.trim() || undefined,
      location: request.location || '',
      observations: request.observations || '',
      subjectId: request.subjectId,
      authorityId: request.authorityId,
      roomId: request.roomId,
      userId: request.userId,
      clientId: request.clientId,
      newClient: request.newClient,
      isDirectAppeal: request.isDirectAppeal,
      sourceCaseNumber: request.sourceCaseNumber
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
    where: { id },
    relations: ['authority', 'client', 'subject', 'room'],
    select: {
      id: true,
      caseNumber: true,
      location: true,
      observations: true,
      currentStage: true,
      caseStatus: true,
      lastUpdateDate: true,
      statusColor: true,
      authority: { id: true, name: true },
      client: { id: true, name: true },
      subject: { id: true, name: true },
      room: { id: true, roomName: true, roomNumber: true }
    }
  });
  
  if (!caseFile) {
    throw new NotFoundException(`Expediente con ID ${id} no encontrado`);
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

        // Tareas asignadas al usuario con estados pendientes
        const assignedTasksCount = await this.taskRepository
          .createQueryBuilder('task')
          .innerJoin('task.caseFile', 'caseFile')
          .innerJoin('caseFile.users', 'user')
          .innerJoin('task.statusTask', 'statusTask')
          .where('caseFile.subjectId = :subjectId', { subjectId: subject.id })
          .andWhere('user.id = :userId', { userId })
          .andWhere('task.assignedToId = :userId', { userId })
          .andWhere('statusTask.id IN (:...statusIds)', { statusIds: [1, 4] })
          .getCount();

        // Tareas por revisar: asignadas por el usuario con estados que requieren revisión
        const tasksToReviewCount = await this.taskRepository
          .createQueryBuilder('task')
          .innerJoin('task.caseFile', 'caseFile')
          .innerJoin('caseFile.users', 'user')
          .innerJoin('task.statusTask', 'statusTask')
          .where('caseFile.subjectId = :subjectId', { subjectId: subject.id })
          .andWhere('user.id = :userId', { userId })
          .andWhere('task.assignedById = :userId', { userId })
          .andWhere('statusTask.name IN (:...reviewStatuses)', { reviewStatuses: ['En revisión', 'Entregada'] })
          .getCount();

        const pendingTasksCount = assignedTasksCount + tasksToReviewCount;

        const overdueCasesCount = await this.caseFilesRepository
          .createQueryBuilder('caseFile')
          .innerJoin('caseFile.users', 'user')
          .where('caseFile.subjectId = :subjectId', { subjectId: subject.id })
          .andWhere('user.id = :userId', { userId })
          .andWhere('caseFile.isOverdue = :isOverdue', { isOverdue: true })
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

            // Tareas asignadas al usuario con estados pendientes
            const authorityAssignedTasks = await this.taskRepository
              .createQueryBuilder('task')
              .innerJoin('task.caseFile', 'caseFile')
              .innerJoin('caseFile.users', 'user')
              .innerJoin('task.statusTask', 'statusTask')
              .where('caseFile.authorityId = :authorityId', { authorityId: authority.id })
              .andWhere('user.id = :userId', { userId })
              .andWhere('task.assignedToId = :userId', { userId })
              .andWhere('statusTask.id IN (:...statusIds)', { statusIds: [1, 4] })
              .getCount();

            // Tareas por revisar: asignadas por el usuario con estados que requieren revisión
            const authorityTasksToReview = await this.taskRepository
              .createQueryBuilder('task')
              .innerJoin('task.caseFile', 'caseFile')
              .innerJoin('caseFile.users', 'user')
              .innerJoin('task.statusTask', 'statusTask')
              .where('caseFile.authorityId = :authorityId', { authorityId: authority.id })
              .andWhere('user.id = :userId', { userId })
              .andWhere('task.assignedById = :userId', { userId })
              .andWhere('statusTask.name IN (:...reviewStatuses)', { reviewStatuses: ['En revisión', 'Entregada'] })
              .getCount();

            const authorityPendingTasks = authorityAssignedTasks + authorityTasksToReview;

            const authorityOverdueCases = await this.caseFilesRepository
              .createQueryBuilder('caseFile')
              .innerJoin('caseFile.users', 'user')
              .where('caseFile.authorityId = :authorityId', { authorityId: authority.id })
              .andWhere('user.id = :userId', { userId })
              .andWhere('caseFile.isOverdue = :isOverdue', { isOverdue: true })
              .getCount();

            authoritiesWithStats.push({
              id: authority.id,
              name: authority.name,
              type: authority.type,
              casesCount: authorityCasesCount,
              pendingTasksCount: authorityPendingTasks,
              overdueCases: authorityOverdueCases
            });
          }
        }

        result.push({
          id: subject.id,
          name: subject.name,
          totalCases: userCasesCount,
          pendingTasksCount,
          overdueCases: overdueCasesCount,
          authorities: authoritiesWithStats
        });
      }

      return result;
    } catch (error) {
      throw new Error(`Error al obtener resumen de materias y autoridades: ${error.message}`);
    }
  }

  /**
   * Obtiene el resumen completo de materias y autoridades con conteo de TODOS los casos y tareas pendientes
   * @returns Array de materias con sus autoridades y estadísticas completas (sin filtrar por usuario)
   */
  async GetSubjectsAndAuthoritiesSummaryAll(): Promise<any[]> {
    try {
      const subjects = await this.subjectRepository.find({
        relations: ['authorities'],
        order: { name: 'ASC' }
      });

      const result = [];

      for (const subject of subjects) {
        const totalCasesCount = await this.caseFilesRepository
          .createQueryBuilder('caseFile')
          .where('caseFile.subjectId = :subjectId', { subjectId: subject.id })
          .getCount();

        const pendingTasksCount = await this.taskRepository
          .createQueryBuilder('task')
          .innerJoin('task.caseFile', 'caseFile')
          .innerJoin('task.statusTask', 'statusTask')
          .where('caseFile.subjectId = :subjectId', { subjectId: subject.id })
          .andWhere('statusTask.id IN (:...statusIds)', { statusIds: [1, 4] })
          .getCount();

        const overdueCasesCount = await this.caseFilesRepository
          .createQueryBuilder('caseFile')
          .where('caseFile.subjectId = :subjectId', { subjectId: subject.id })
          .andWhere('caseFile.isOverdue = :isOverdue', { isOverdue: true })
          .getCount();

        const authoritiesWithStats = [];
        
        if (subject.authorities && subject.authorities.length > 0) {
          for (const authority of subject.authorities) {
            const authorityCasesCount = await this.caseFilesRepository
              .createQueryBuilder('caseFile')
              .where('caseFile.authorityId = :authorityId', { authorityId: authority.id })
              .getCount();

            const authorityPendingTasks = await this.taskRepository
              .createQueryBuilder('task')
              .innerJoin('task.caseFile', 'caseFile')
              .innerJoin('task.statusTask', 'statusTask')
              .where('caseFile.authorityId = :authorityId', { authorityId: authority.id })
              .andWhere('statusTask.id IN (:...statusIds)', { statusIds: [1, 4] })
              .getCount();

            const authorityOverdueCases = await this.caseFilesRepository
              .createQueryBuilder('caseFile')
              .where('caseFile.authorityId = :authorityId', { authorityId: authority.id })
              .andWhere('caseFile.isOverdue = :isOverdue', { isOverdue: true })
              .getCount();

            authoritiesWithStats.push({
              id: authority.id,
              name: authority.name,
              type: authority.type,
              casesCount: authorityCasesCount,
              pendingTasksCount: authorityPendingTasks,
              overdueCases: authorityOverdueCases
            });
          }
        }
        
        result.push({
          id: subject.id,
          name: subject.name,
          totalCases: totalCasesCount,
          pendingTasksCount,
          overdueCases: overdueCasesCount,
          authorities: authoritiesWithStats
        });
      }

      return result;
    } catch (error) {
      throw new Error(`Error al obtener resumen completo de materias y autoridades: ${error.message}`);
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


  async GetAllCasesPaginated(filters: CaseFileFilters): Promise<PaginatedCaseFileResponse> {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 10;
      const skip = (page - 1) * limit;
      const sortBy = filters.sortBy || 'caseNumber';
      const sortOrder = filters.sortOrder || 'DESC';

      const queryBuilder = this.caseFilesRepository
        .createQueryBuilder('caseFile')
        .leftJoinAndSelect('caseFile.client', 'client')
        .leftJoinAndSelect('caseFile.subject', 'subject')
        .leftJoinAndSelect('caseFile.authority', 'authority')
        .leftJoinAndSelect('caseFile.users', 'user')
        .leftJoinAndSelect('user.role', 'role')
        .select([
          'caseFile.id',
          'caseFile.caseNumber',
          'caseFile.location',
          'caseFile.observations',
          'caseFile.currentStage',
          'caseFile.caseStatus',
          'caseFile.lastUpdateDate',
          'caseFile.statusColor',
          'caseFile.isOverdue',
          'subject.id',
          'subject.name',
          'authority.id',
          'authority.name',
          'client.id',
          'client.name',
          'client.phoneNumber',
          'client.email',
          'client.address',
          'user.id',
          'user.firstName',
          'user.lastName',
          'role.name',
          'role.accessLevel'
        ]);

      if (filters.search && filters.search.trim()) {
        const trimmedSearch = filters.search.trim();
        const isNumeric = /^\d+$/.test(trimmedSearch);
        
        if (isNumeric) {
          queryBuilder.where('caseFile.id = :id', { id: parseInt(trimmedSearch, 10) });
        } else {
          queryBuilder.where(
            '(LOWER(caseFile.caseNumber) LIKE LOWER(:search) OR LOWER(client.name) LIKE LOWER(:search))',
            { search: `%${trimmedSearch}%` }
          );
        }
      }

      if (filters.subjectId) {
        queryBuilder.andWhere('caseFile.subjectId = :subjectId', { subjectId: filters.subjectId });
      }

      if (filters.authorityId) {
        queryBuilder.andWhere('caseFile.authorityId = :authorityId', { authorityId: filters.authorityId });
      }

      if (filters.isDirectAppeal !== undefined && filters.isDirectAppeal !== null) {
        queryBuilder.andWhere('caseFile.isDirectAppeal = :isDirectAppeal', { isDirectAppeal: filters.isDirectAppeal });
      }

      if (filters.roomId) {
        queryBuilder.andWhere('caseFile.roomId = :roomId', { roomId: filters.roomId });
      }

      if (filters.isOverdue !== undefined && filters.isOverdue !== null) {
        queryBuilder.andWhere('caseFile.isOverdue = :isOverdue', { isOverdue: filters.isOverdue });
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

      const trimmedSearch = searchTerm.trim();
      const isNumeric = /^\d+$/.test(trimmedSearch);

      const queryBuilder = this.caseFilesRepository
        .createQueryBuilder('caseFile')
        .leftJoinAndSelect('caseFile.subject', 'subject') 
        .leftJoinAndSelect('caseFile.client', 'client')
        .select([
          'caseFile.id',
          'caseFile.caseNumber',
          'caseFile.location',
          'caseFile.observations',
          'caseFile.currentStage',
          'caseFile.caseStatus',
          'caseFile.lastUpdateDate',
          'caseFile.statusColor',
          'caseFile.isOverdue',
          'subject.id',        
          'subject.name',
          'client.id',
          'client.name'
        ]);

      // Si es numérico, buscar por ID
      if (isNumeric) {
        queryBuilder.where('caseFile.id = :id', { id: parseInt(trimmedSearch, 10) });
      } else {
        // Buscar por caseNumber o nombre de cliente
        queryBuilder.where(
          '(LOWER(caseFile.caseNumber) LIKE LOWER(:searchTerm) OR LOWER(client.name) LIKE LOWER(:searchTerm))',
          { searchTerm: `%${trimmedSearch}%` }
        );
      }

      if (filters.subjectId) {
        queryBuilder.andWhere('caseFile.subjectId = :subjectId', { 
          subjectId: filters.subjectId 
        });
      }

      if (filters.authorityId) {
        queryBuilder.andWhere('caseFile.authorityId = :authorityId', { 
          authorityId: filters.authorityId 
        });
      }

      if (filters.isDirectAppeal !== undefined && filters.isDirectAppeal !== null) {
        queryBuilder.andWhere('caseFile.isDirectAppeal = :isDirectAppeal', { isDirectAppeal: filters.isDirectAppeal });
      }

      if (filters.roomId) {
        queryBuilder.andWhere('caseFile.roomId = :roomId', { roomId: filters.roomId });
      }

      if (filters.isOverdue !== undefined && filters.isOverdue !== null) {
        queryBuilder.andWhere('caseFile.isOverdue = :isOverdue', { isOverdue: filters.isOverdue });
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

  async GetCaseFileHistory(caseFileId: number, opts?: { q?: string; order?: 'chronological' | 'alphabetical'; page?: number; limit?: number }) {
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
        'documents.task.priority',
        'trackingCaseFiles',
        'trackingCaseFiles.document',
        'trackingCaseFiles.document.file',
        'trackingCaseFiles.document.documentType',
        'trackingCaseFiles.updateByUser',
        'trackingCaseFiles.trackingHeader',
        'trackingCaseFiles.trackingHeader.authority'
      ]
    });

    if (!caseFile) throw new NotFoundException(`Expediente con ID ${caseFileId} no encontrado`);

    const subWorkflows = await this.subWorkflowTrackingCaseFileRepository.find({
      where: { caseFile: { id: caseFileId } },
      relations: [
        'trackingTable',
        'trackingHeader',
        'updatedByUser',
        'document',
        'document.file',
        'document.documentType'
      ],
      order: { createdAt: 'DESC' }
    });

    const historyByTask = new Map<string | number, any>();

    const buildTaskInfoFromTask = (task: any, fallbackTitle: string, fallbackAssignedBy: string) => {
      if (task) {
        return {
          id: task.id,
          title: task.title || fallbackTitle,
          assignedBy: task.assignedBy ? `${task.assignedBy.firstName} ${task.assignedBy.lastName}` : fallbackAssignedBy,
          assignedTo: task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}` : null
        };
      }
      return { id: null, title: fallbackTitle, assignedBy: fallbackAssignedBy, assignedTo: null };
    };

    const pushDoc = (
      key: string | number,
      doc: any,
      taskInfo: any,
      createdAt: Date,
      displayDate?: Date,
      extra?: Partial<{
        kind: string;
        trackingDate: Date;
        dueDate: Date;
        trackingValue: string | null;
        trackingValueDisplay: string | null;
        trackingValueType: TrackingValueType;
        comments: string | null;
      }>,
    ) => {
      if (!historyByTask.has(key)) {
        historyByTask.set(key, {
          task: taskInfo,
          documents: [],
          createdAt,
          displayDate: displayDate || createdAt,
          kind: extra?.kind,
        });
      }
      const entry = historyByTask.get(key);
      if (doc && doc.file) {
        entry.documents.push({
          id: doc.id,
          createdAt: doc.createdAt,
          file: { ...doc.file, documentType: doc.documentType?.name }
        });
      }
      if (doc?.task && new Date(createdAt) < new Date(entry.createdAt)) {
        entry.createdAt = createdAt;
      } else if (!doc?.task && new Date(createdAt) > new Date(entry.createdAt)) {
        entry.createdAt = createdAt;
      }
      if (displayDate) entry.displayDate = displayDate;
      if (extra?.trackingDate) entry.trackingDate = extra.trackingDate;
      if (extra?.dueDate) entry.dueDate = extra.dueDate;
      if (extra?.kind) entry.kind = extra.kind;
      if (extra?.trackingValue !== undefined) entry.trackingValue = extra.trackingValue;
      if (extra?.trackingValueDisplay !== undefined) entry.trackingValueDisplay = extra.trackingValueDisplay;
      if (extra?.trackingValueType !== undefined) entry.trackingValueType = extra.trackingValueType;
      if (extra?.comments !== undefined) entry.comments = extra.comments;
    };

    // Documentos (apoyo o con tarea)
    const addedDocumentsByBatch = new Map<string, any[]>();
    
    for (const document of caseFile.documents || []) {
      if (!document?.file) continue;
      if ((document.documentType?.name || '').toLowerCase() === 'seguimiento') continue;
      
      const documentTypeName = (document.documentType?.name || '').toLowerCase();
      const isAddedToCaseFile = documentTypeName === 'agregados al expediente';
      
      if (isAddedToCaseFile && !document.task) {
        const batchKey = document.uploadBatchId || `doc-${document.id}`;
        if (!addedDocumentsByBatch.has(batchKey)) {
          addedDocumentsByBatch.set(batchKey, []);
        }
        addedDocumentsByBatch.get(batchKey)!.push(document);
      } else {
        const key = document.task?.id ?? `doc-${document.id}`;
        const uploader = document.uploadedBy ? `${document.uploadedBy.firstName} ${document.uploadedBy.lastName}` : 'Sistema';
        const title = document.task ? (document.task.title || 'Tarea') : (document.documentType?.name || 'Documento');
        const taskInfo = buildTaskInfoFromTask(document.task, title, uploader);
        const groupTimestamp = document.task?.createdAt || document.createdAt;
        pushDoc(key, document, taskInfo, groupTimestamp, undefined, { kind: document.task ? 'task' : 'support', dueDate: document.task?.dueDate || undefined });
      }
    }
    
    for (const [batchKey, documents] of addedDocumentsByBatch.entries()) {
      if (documents.length === 0) continue;
      
      const firstDoc = documents[0];
      const uploader = firstDoc.uploadedBy ? `${firstDoc.uploadedBy.firstName} ${firstDoc.uploadedBy.lastName}` : 'Sistema';
      const title = 'Agregados al expediente';
      const taskInfo = buildTaskInfoFromTask(null, title, uploader);
      const key = `added-${caseFileId}-${batchKey}`;
      
      const groupTimestamp = firstDoc.createdAt;
      
      for (const doc of documents) {
        pushDoc(key, doc, taskInfo, groupTimestamp, undefined, { kind: 'support' });
      }
    }

    // Seguimientos
    for (const tracking of caseFile.trackingCaseFiles || []) {
      const key = `tracking-${tracking.id}`;
      const assignedByName = tracking.updateByUser ? `${tracking.updateByUser.firstName} ${tracking.updateByUser.lastName}` : 'Sistema';
      const tableName = tracking.trackingHeader?.authority?.name || 'Seguimiento de expedientes';
      const headerName = tracking.trackingHeader?.headerName || 'Seguimiento';
      const title = `${tableName} - ${headerName}`;
      const taskInfo = buildTaskInfoFromTask(null, title, assignedByName);
      const trackingBaseDate = tracking.trackingDate || tracking.createdAt;
      const valueType = tracking.valueType || TrackingValueType.DATE;
      const trackingValue =
        valueType === TrackingValueType.TEXT
          ? tracking.valueText || null
          : trackingBaseDate
            ? trackingBaseDate.toISOString()
            : null;
      const trackingValueDisplay =
        valueType === TrackingValueType.TEXT
          ? tracking.valueText || null
          : this.FormatDateForDisplay(trackingBaseDate) || null;

      pushDoc(
        key,
        tracking.document,
        taskInfo,
        trackingBaseDate || tracking.createdAt,
        trackingBaseDate,
        {
          kind: 'tracking',
          trackingDate: trackingBaseDate,
          trackingValue,
          trackingValueDisplay,
          trackingValueType: valueType,
          comments: tracking.comments || null,
        },
      );
    }

    // Subworkflows
    for (const subWorkflow of subWorkflows || []) {
      const key = `subworkflow-${subWorkflow.id}`;
      const assignedByName = subWorkflow.updatedByUser 
        ? `${subWorkflow.updatedByUser.firstName} ${subWorkflow.updatedByUser.lastName}` 
        : 'Sistema';
      const tableName = subWorkflow.trackingTable?.tableName || 'Workflow';
      const headerName = subWorkflow.trackingHeader?.headerName || 'Workflow';
      const title = `${tableName} - ${headerName}`;
      const taskInfo = buildTaskInfoFromTask(null, title, assignedByName);
      const displayDate = subWorkflow.trackingDate || subWorkflow.updatedAt || subWorkflow.createdAt;
      // Mapear SubWorkflowValueType a TrackingValueType para consistencia (ambos enums tienen los mismos valores)
      const valueType = (subWorkflow.valueType === 'TEXT' ? TrackingValueType.TEXT : TrackingValueType.DATE) as TrackingValueType;
      const trackingValue =
        valueType === TrackingValueType.TEXT
          ? subWorkflow.valueText || null
          : displayDate
            ? displayDate.toISOString()
            : null;
      const trackingValueDisplay =
        valueType === TrackingValueType.TEXT
          ? subWorkflow.valueText || null
          : this.FormatDateForDisplay(displayDate) || null;
      
      // Si tiene documento, incluirlo en el historial
      if (subWorkflow.document && subWorkflow.document.file) {
        pushDoc(key, subWorkflow.document, taskInfo, subWorkflow.createdAt, displayDate, { 
          kind: 'subworkflow', 
          trackingDate: displayDate,
          trackingValue,
          trackingValueDisplay,
          trackingValueType: valueType,
          comments: subWorkflow.comments || null,
        });
      } else {
        // Si no tiene documento, crear entrada sin documento
        pushDoc(key, null, taskInfo, subWorkflow.createdAt, displayDate, { 
          kind: 'subworkflow', 
          trackingDate: displayDate,
          trackingValue,
          trackingValueDisplay,
          trackingValueType: valueType,
          comments: subWorkflow.comments || null,
        });
      }
    }

    let historyItems = Array.from(historyByTask.values());
    const q = (opts?.q || '').trim().toLowerCase();
    if (q) {
      historyItems = historyItems.filter(item => {
        const taskTitle = item.task?.title?.toLowerCase() || '';
        const assignedBy = item.task?.assignedBy?.toLowerCase() || '';
        const anyFileMatch = (item.documents || []).some(d => d.file && (d.file.originalFileName || d.file.name || '').toLowerCase().includes(q));
        const trackingValue = (item.trackingValueDisplay || '').toLowerCase();
        return taskTitle.includes(q) || assignedBy.includes(q) || anyFileMatch || trackingValue.includes(q);
      });
    }

    const order = opts?.order || 'chronological';
    if (order === 'alphabetical') {
      historyItems.sort((a, b) => (a.task?.title || '').localeCompare(b.task?.title || '', 'es', { sensitivity: 'base' }));
    } else {
      historyItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    // paginación
    const page = opts?.page && opts.page > 0 ? opts.page : 1;
    const limit = opts?.limit && opts.limit > 0 ? opts.limit : 10;
    const total = historyItems.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const paginated = historyItems.slice(start, start + limit);

    return {
      caseFile: {
        id: caseFile.id,
        caseNumber: caseFile.caseNumber,
        location: caseFile.location,
        observations: caseFile.observations,
        currentStage: caseFile.currentStage,
        caseStatus: caseFile.caseStatus
      },
      history: paginated,
      meta: { total, page, limit, totalPages }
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

  private FormatDateForDisplay(date?: Date | string | null): string | null {
    if (!date) {
      return null;
    }

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }

    const day = parsed.getUTCDate().toString().padStart(2, '0');
    const month = (parsed.getUTCMonth() + 1).toString().padStart(2, '0');
    const year = parsed.getUTCFullYear().toString();
    return `${day}/${month}/${year}`;
  }


  async GetCaseFilesByClient(clientId: number): Promise<Array<{
    id: number;
    caseNumber: string;
    observations?: string;
    caseStatus: string;
    lastUpdateDate: Date | null;
    authority?: { id: number; name: string };
    lawyers?: Array<{ id: number; name: string; role: string; accessLevel: number }>;
  }>> {
    const cases = await this.caseFilesRepository
      .createQueryBuilder('caseFile')
      .leftJoin('caseFile.authority', 'authority')
      .leftJoin('caseFile.users', 'user')
      .leftJoin('user.role', 'role')
      .select([
        'caseFile.id',
        'caseFile.caseNumber',
        'caseFile.observations',
        'caseFile.caseStatus',
        'caseFile.lastUpdateDate',
        'authority.id',
        'authority.name',
        'user.id',
        'user.firstName',
        'user.lastName',
        'role.name',
        'role.accessLevel'
      ])
      .where('caseFile.clientId = :clientId', { clientId })
      .orderBy('caseFile.lastUpdateDate', 'DESC')
      .addOrderBy('role.accessLevel', 'DESC')
      .getMany();

    // Mapear usuarios por expediente y ordenarlos por accessLevel desc
    const result = cases.map((cf: any) => {
      const users = (cf.users || []) as Array<any>;
      const lawyers = users
        .map(u => ({
          id: u.id,
          name: `${u.firstName} ${u.lastName}`.trim(),
          role: u.role?.name || 'Usuario',
          accessLevel: typeof u.role?.accessLevel === 'number' ? u.role.accessLevel : 0,
        }))
        .sort((a, b) => b.accessLevel - a.accessLevel);

      return {
        id: cf.id,
        caseNumber: cf.caseNumber,
        observations: cf.observations,
        caseStatus: cf.caseStatus,
        lastUpdateDate: cf.lastUpdateDate ?? null,
        authority: cf.authority ? { id: cf.authority.id, name: cf.authority.name } : undefined,
        lawyers,
      };
    });

    return result as any;
  }

  async GetCaseFileForEdit(caseFileId: number): Promise<{
  id: number;
  caseNumber: string;
  location: string;
  observations: string;
  caseStatus: string;
  subject?: { id: number; name: string };
  authority?: { id: number; name: string };
  client: { id: number; name: string; email: string; phoneNumber: string };
  assignedUsers: Array<{ id: number; firstName: string; lastName: string; email: string }>;
}> {
  const caseFile = await this.caseFilesRepository
    .createQueryBuilder('caseFile')
    .leftJoin('caseFile.subject', 'subject')
    .leftJoin('caseFile.authority', 'authority')
    .leftJoin('caseFile.client', 'client')
    .leftJoin('caseFile.users', 'user')
    .select([
      'caseFile.id',
      'caseFile.caseNumber',
      'caseFile.location',
      'caseFile.observations',
      'caseFile.caseStatus',
      'subject.id',
      'subject.name',
      'authority.id',
      'authority.name',
      'client.id',
      'client.name',
      'client.email',
      'client.phoneNumber',
      'user.id',
      'user.firstName',
      'user.lastName',
      'user.email'
    ])
    .where('caseFile.id = :caseFileId', { caseFileId })
    .getOne();

  if (!caseFile) {
    throw new NotFoundException(`Expediente con ID ${caseFileId} no encontrado`);
  }

  return {
    id: caseFile.id,
    caseNumber: caseFile.caseNumber,
    location: caseFile.location || '',
    observations: caseFile.observations || '',
    caseStatus: caseFile.caseStatus,
    subject: (caseFile as any).subject ? {
      id: (caseFile as any).subject.id,
      name: (caseFile as any).subject.name
    } : undefined,
    authority: (caseFile as any).authority ? {
      id: (caseFile as any).authority.id,
      name: (caseFile as any).authority.name
    } : undefined,
    client: {
      id: (caseFile as any).client.id,
      name: (caseFile as any).client.name,
      email: (caseFile as any).client.email || '',
      phoneNumber: (caseFile as any).client.phoneNumber || ''
    },
    assignedUsers: ((caseFile as any).users || []).map((u: any) => ({
      id: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email
    }))
  };
}


  async UpdateCaseFileRoom(
    caseFileId: number,
    roomId: number | null,
    userPayload: PayloadDto
  ): Promise<CaseFile> {
    const loggedUser = await this.GetUserOrFail(userPayload.id);
    const userRoleName = loggedUser.role?.name || loggedUser.roleMapping?.principalType;
    const rolesAutorizados = ['Gerente', 'Socio', 'Abogado', 'SuperAdmin', 'Admin'];
    
    if (!rolesAutorizados.includes(userRoleName)) {
      throw new ForbiddenException('No tienes autorización para cambiar la sala del expediente.');
    }

    const caseFile = await this.caseFilesRepository.findOne({
      where: { id: caseFileId },
      relations: ['subject', 'room']
    });

    if (!caseFile) {
      throw new NotFoundException(`Expediente con ID ${caseFileId} no encontrado`);
    }

    if (roomId !== null) {
      const room = await this.roomRepository.findOne({
        where: { id: roomId },
        relations: ['subject']
      });
      
      if (!room) {
        throw new NotFoundException(`Sala con ID ${roomId} no encontrada`);
      }
      
      if (room.subject?.id !== caseFile.subject?.id) {
        throw new BadRequestException('La sala debe pertenecer a la misma materia que el expediente');
      }
      
      caseFile.room = room;
    } else {
      caseFile.room = null;
    }

    return await this.caseFilesRepository.save(caseFile);
  }

  async UpdateCaseFileBasicInfo(
  caseFileId: number,
  updateData: {
    caseNumber?: string | null;
    location?: string;
    observations?: string;
    subjectId?: number;
    authorityId?: number;
    userId?: number[];
  },
  userPayload: PayloadDto
): Promise<{
  id: number;
  caseNumber: string | null;
  location: string;
  observations: string;
  lastUpdateDate: Date;
  subject?: { id: number; name: string };
  authority?: { id: number; name: string };
  client: { id: number; name: string };
  assignedUsers: Array<{ id: number; name: string }>;
}> {
  const loggedUser = await this.GetUserOrFail(userPayload.id);
  const userRoleName = loggedUser.role?.name || loggedUser.roleMapping?.principalType;
  const rolesAutorizados = ['Gerente', 'Socio', 'SuperAdmin', 'Admin'];
  
  if (!rolesAutorizados.includes(userRoleName)) {
    throw new ForbiddenException('No tienes autorización para editar expedientes.');
  }

  const caseFile = await this.caseFilesRepository.findOne({
    where: { id: caseFileId },
    relations: ['subject', 'authority', 'client', 'users']
  });

  if (!caseFile) {
    throw new NotFoundException(`Expediente con ID ${caseFileId} no encontrado`);
  }

  if (updateData.caseNumber !== undefined) {
    const normalizedCaseNumber = updateData.caseNumber?.trim() || undefined;

    if (normalizedCaseNumber && normalizedCaseNumber !== caseFile.caseNumber) {
      const existingCase = await this.caseFilesRepository.findOne({
        where: { caseNumber: normalizedCaseNumber }
      });
      
      if (existingCase && existingCase.id !== caseFileId) {
        throw new BadRequestException(`Ya existe un expediente con el número ${normalizedCaseNumber}`);
      }
      
      caseFile.caseNumber = normalizedCaseNumber;
    } else if (!normalizedCaseNumber) {
      caseFile.caseNumber = null;
    }
  }

  if (updateData.location !== undefined) {
    caseFile.location = updateData.location;
  }
  
  if (updateData.observations !== undefined) {
    caseFile.observations = updateData.observations;
  }

  if (updateData.subjectId) {
    const subject = await this.subjectRepository.findOne({
      where: { id: updateData.subjectId }
    });
    
    if (!subject) {
      throw new NotFoundException(`Materia con ID ${updateData.subjectId} no encontrada`);
    }
    
    caseFile.subject = subject;
  }

  if (updateData.authorityId) {
    const authority = await this.authorityRepository.findOne({
      where: { id: updateData.authorityId }
    });
    
    if (!authority) {
      throw new NotFoundException(`Autoridad con ID ${updateData.authorityId} no encontrada`);
    }
    
    caseFile.authority = authority;
  }

  if (updateData.userId && updateData.userId.length > 0) {
    const users = await this.userRepository.find({
      where: { id: In(updateData.userId) },
      relations: ['role', 'roleMapping', 'roleMapping.role']
    });

    if (users.length !== updateData.userId.length) {
      throw new BadRequestException('Uno o más usuarios no fueron encontrados');
    }

    caseFile.users = users;
  }

  caseFile.lastUpdateDate = new Date();

  const savedCaseFile = await this.caseFilesRepository.save(caseFile);

  return {
    id: savedCaseFile.id,
    caseNumber: savedCaseFile.caseNumber,
    location: savedCaseFile.location || '',
    observations: savedCaseFile.observations || '',
    lastUpdateDate: savedCaseFile.lastUpdateDate,
    subject: savedCaseFile.subject ? {
      id: savedCaseFile.subject.id,
      name: savedCaseFile.subject.name
    } : undefined,
    authority: savedCaseFile.authority ? {
      id: savedCaseFile.authority.id,
      name: savedCaseFile.authority.name
    } : undefined,
    client: {
      id: savedCaseFile.client.id,
      name: savedCaseFile.client.name
    },
    assignedUsers: (savedCaseFile.users || []).map(u => ({
      id: u.id,
      name: `${u.firstName} ${u.lastName}`.trim()
      }))
    };
  }

  async UpdateCaseNumber(
    caseFileId: number,
    caseNumber: string | null | undefined,
    userPayload: PayloadDto,
  ): Promise<{ id: number; caseNumber: string | null }> {
    await this.GetUserOrFail(userPayload.id);

    const caseFile = await this.caseFilesRepository.findOne({
      where: { id: caseFileId },
    });

    if (!caseFile) {
      throw new NotFoundException(`Expediente con ID ${caseFileId} no encontrado`);
    }

    const normalizedCaseNumber = caseNumber?.trim() || undefined;

    if (normalizedCaseNumber) {
      const existingCase = await this.caseFilesRepository.findOne({
        where: { caseNumber: normalizedCaseNumber },
      });

      if (existingCase && existingCase.id !== caseFileId) {
        throw new BadRequestException(`Ya existe un expediente con el número ${normalizedCaseNumber}`);
      }

      caseFile.caseNumber = normalizedCaseNumber;
    } else {
      caseFile.caseNumber = null;
    }

    const saved = await this.caseFilesRepository.save(caseFile);

    return {
      id: saved.id,
      caseNumber: saved.caseNumber,
    };
  }

  private async CopyDocumentsFromSourceCase(sourceCaseNumber: string, targetCaseFileId: number): Promise<void> {
    const trimmedCaseNumber = sourceCaseNumber.trim();
    
    const sourceCase = await this.caseFilesRepository.findOne({
      where: { caseNumber: trimmedCaseNumber },
      select: ['id']
    });

    if (!sourceCase) {
      throw new NotFoundException(`El expediente "${trimmedCaseNumber}" no existe`);
    }

    const sourceCaseFileId = sourceCase.id;

    const targetCase = await this.caseFilesRepository.findOne({
      where: { id: targetCaseFileId },
      select: ['caseNumber']
    });

    if (!targetCase) {
      throw new NotFoundException(`Expediente destino con ID ${targetCaseFileId} no encontrado`);
    }

    const documentMap = await this.CopyAllDocuments(sourceCaseFileId, targetCaseFileId);

    const taskMap = await this.CopyTasks(sourceCaseFileId, targetCaseFileId, documentMap);

    await this.CopyTrackingCaseFiles(sourceCaseFileId, targetCaseFileId, targetCase.caseNumber, documentMap);

    await this.CopySubWorkflows(sourceCaseFileId, targetCaseFileId, targetCase.caseNumber, documentMap);
  }

  private async CopyAllDocuments(
    sourceCaseFileId: number, 
    targetCaseFileId: number
  ): Promise<Map<number, Document>> {
    const sourceDocuments = await this.documentsRepository.find({
      where: { caseFile: { id: sourceCaseFileId } },
      relations: ['file', 'documentType', 'uploadedBy', 'task']
    });

    const documentMap = new Map<number, Document>();

    for (const doc of sourceDocuments) {
      try {
        let copiedFile: File | null = null;
        if (doc.file) {
          copiedFile = await this.filesService.CopyFile(doc.file.id, targetCaseFileId);
        }

        const newDocument = this.documentsRepository.create({
          observations: doc.observations,
          documentType: doc.documentType,
          file: copiedFile,
          uploadedBy: doc.uploadedBy,
          caseFile: { id: targetCaseFileId } as any,
          task: null,
          version: doc.version,
          documentFather: null
        });

        const savedDocument = await this.documentsRepository.save(newDocument);
        documentMap.set(doc.id, savedDocument);
      } catch (error) {
        console.error(`Error copiando documento ${doc.id}:`, error);
      }
    }

    return documentMap;
  }

  private async CopyTasks(
    sourceCaseFileId: number, 
    targetCaseFileId: number,
    documentMap: Map<number, Document>
  ): Promise<Map<number, Task>> {
    const sourceTasks = await this.taskRepository.find({
      where: { caseFile: { id: sourceCaseFileId } },
      relations: ['assignedTo', 'assignedBy', 'statusTask', 'priority', 'documents', 'instructions', 'taskComments', 'taskComments.user']
    });

    const taskMap = new Map<number, Task>();

    for (const task of sourceTasks) {
      try {
        const newTask = this.taskRepository.create({
          title: task.title,
          description: task.description,
          policiesAndProcedures: task.policiesAndProcedures,
          dueDate: task.dueDate,
          priority: task.priority,
          statusTask: task.statusTask,
          caseFile: { id: targetCaseFileId } as any,
          assignedTo: task.assignedTo,
          assignedBy: task.assignedBy
        });
        const savedTask = await this.taskRepository.save(newTask);
        taskMap.set(task.id, savedTask);

        if (task.documents && task.documents.length > 0) {
          for (const taskDoc of task.documents) {
            if (documentMap.has(taskDoc.id)) {
              const copiedDoc = documentMap.get(taskDoc.id)!;
              copiedDoc.task = savedTask;
              await this.documentsRepository.save(copiedDoc);
            }
          }
        }

        if (task.instructions && task.instructions.length > 0) {
          for (const instruction of task.instructions) {
            const newInstruction = this.instructionsRepository.create({
              title: instruction.title,
              description: instruction.description,
              order: instruction.order,
              isActive: instruction.isActive,
              task: savedTask
            });
            await this.instructionsRepository.save(newInstruction);
          }
        }

        if (task.taskComments && task.taskComments.length > 0) {
          for (const comment of task.taskComments) {
            const newComment = this.taskCommentsRepository.create({
              comment: comment.comment,
              isActive: comment.isActive,
              task: savedTask,
              user: comment.user
            });
            await this.taskCommentsRepository.save(newComment);
          }
        }
      } catch (error) {
        console.error(`Error copiando tarea ${task.id}:`, error);
      }
    }

    return taskMap;
  }


  private async CopyTrackingCaseFiles(
    sourceCaseFileId: number, 
    targetCaseFileId: number,
    targetCaseNumber: string,
    documentMap: Map<number, Document>
  ): Promise<void> {
    const sourceTrackings = await this.trackingRepository.find({
      where: { caseFile: { id: sourceCaseFileId } },
      relations: ['trackingHeader', 'updateByUser', 'document']
    });

    for (const tracking of sourceTrackings) {
      try {
        // Usar el documento ya copiado del mapeo
        let copiedDocument: Document | null = null;
        if (tracking.document && documentMap.has(tracking.document.id)) {
          copiedDocument = documentMap.get(tracking.document.id)!;
        }

        const newTracking = this.trackingRepository.create({
          trackingDate: tracking.trackingDate,
          comments: tracking.comments,
          caseFile: { id: targetCaseFileId } as any,
          trackingHeader: tracking.trackingHeader,
          updateByUser: tracking.updateByUser,
          document: copiedDocument
        });

        await this.trackingRepository.save(newTracking);
      } catch (error) {
        console.error(`Error copiando seguimiento ${tracking.id}:`, error);
      }
    }
  }

  private async CopySubWorkflows(
    sourceCaseFileId: number, 
    targetCaseFileId: number,
    targetCaseNumber: string,
    documentMap: Map<number, Document>
  ): Promise<void> {
    const sourceWorkflows = await this.subWorkflowTrackingCaseFileRepository.find({
      where: { caseFile: { id: sourceCaseFileId } },
      relations: ['trackingTable', 'trackingHeader', 'updatedByUser', 'document']
    });

    for (const workflow of sourceWorkflows) {
      try {
        let copiedDocument: Document | null = null;
        if (workflow.document && documentMap.has(workflow.document.id)) {
          copiedDocument = documentMap.get(workflow.document.id)!;
        }

        const newWorkflow = this.subWorkflowTrackingCaseFileRepository.create({
          trackingDate: workflow.trackingDate,
          comments: workflow.comments,
          caseFile: { id: targetCaseFileId } as any,
          trackingTable: workflow.trackingTable,
          trackingHeader: workflow.trackingHeader,
          updatedByUser: workflow.updatedByUser,
          document: copiedDocument
        });

        await this.subWorkflowTrackingCaseFileRepository.save(newWorkflow);
      } catch (error) {
        console.error(`Error copiando workflow ${workflow.id}:`, error);
      }
    }
  }
}