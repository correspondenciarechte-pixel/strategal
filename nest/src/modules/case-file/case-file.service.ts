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

  private checkUserRoles(user: User): void {
    const rolesAutorizados = ['Gerente', 'Socio', 'SuperAdmin', 'Admin'];
    const userRoleName = user.roleMapping?.role?.name;
    if (!userRoleName || !rolesAutorizados.includes(userRoleName)) {
      throw new ForbiddenException('No tienes autorización para crear expedientes.');
    }
  }

  async FindOrCreateCasefile(
    caseFileData: CreateCaseFileDto,
    userPayload: PayloadDto,
  ): Promise<{ caseFile: CaseFile; created: boolean }> {

    const loggedUser = await this.GetUserOrFail(userPayload.id);
    this.checkUserRoles(loggedUser);

    const existingCaseFile = await this.caseFilesRepository.findOne({
      where: { caseNumber: caseFileData.caseNumber, module: caseFileData.module },
    });

    if (existingCaseFile) {
      return { caseFile: existingCaseFile, created: false };
    }

    const newCaseFile = this.caseFilesRepository.create(caseFileData);

    let usersToAssign: User[] = [];
    if (caseFileData.userId?.length) {
      // Usamos In() para buscar todos los usuarios en una sola consulta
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

  async CreateWithDocuments(
    caseFileData: CreateCaseFileDto,
    requirementFiles: Express.Multer.File[],
    supportFiles: Express.Multer.File[],
    userPayload: any,
    requisitosNames: string[] = [],      
    documentosApoyoNames: string[] = []   
  ): Promise<{ caseFile: CaseFile; created: boolean }> {

    const result = await this.FindOrCreateCasefile(caseFileData, userPayload);
    const savedCaseFile = result.caseFile;

    for (const [index, file] of requirementFiles.entries()) {
      const customName = requisitosNames[index] || `Requisito ${index + 1}`;
      
      const uploadedFile = await this.filesService.UploadFile(file);
      const document = await this.documentsService.create({
        caseFile: savedCaseFile,
        type: 'Requisito',
        category: 'Requisito',
        observations: customName  
      });
      uploadedFile.file.document = document;
      await this.filesService.create(uploadedFile.file);

      const requirement = this.caseFileRequirementRepo.create({
        caseFileId: savedCaseFile.id,
        requirementType: 'default',
        documentId: document.id,
      });
      await this.caseFileRequirementRepo.save(requirement);
    }

    for (const [index, file] of supportFiles.entries()) {
      const customName = documentosApoyoNames[index] || `Documento de apoyo ${index + 1}`;
      
      const uploadedFile = await this.filesService.UploadFile(file);
      const document = await this.documentsService.create({
        caseFile: savedCaseFile,
        type: 'Documento de apoyo',
        category: 'Apoyo',
        observations: customName  
      });
      uploadedFile.file.document = document;
      await this.filesService.create(uploadedFile.file);
    }

    return result;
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
}