import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
  ) {}


  async GetUserOrFail(usersRepository: Repository<User>, id: number): Promise<User> {
    const user = await usersRepository.findOne({
      where: { id },
      relations: ['role', 'rolesMapping'],
    });
    if (!user) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    return user;
  }

  private checkUserRoles(user: User) {
    const rolesAutorizados = ['Gerente', 'Socio', 'SuperAdmin', 'Admin'];
    const userRoleName = user.role?.name || user.roleMapping?.principalType;
    if (!rolesAutorizados.includes(userRoleName)) {
      throw new ForbiddenException('No tienes autorización para crear expedientes.');
    }
  }

  /** --- Lógica principal --- */
  async FindOrCreateCasefile(
  caseFileData: CreateCaseFileDto,
  userPayload: PayloadDto,
  usersRepository: Repository<User>
): Promise<{ caseFile: CaseFile; created: boolean }> {

    const loggedUser = await this.GetUserOrFail(usersRepository, userPayload.id);
    this.checkUserRoles(loggedUser);

  const existingCaseFile = await this.caseFilesRepository.findOne({
    where: { caseNumber: caseFileData.caseNumber, module: caseFileData.module },
  });

    if (existingCaseFile) {
      return { caseFile: existingCaseFile, created: false };
    }

    let subject: Subject | undefined;
    if (caseFileData.subjectId) {
      subject = await this.subjectRepository.findOne({ where: { id: caseFileData.subjectId } });
      if (!subject) {
        throw new NotFoundException(`Subject con ID ${caseFileData.subjectId} no encontrado`);
      }
    }

    const newCaseFile = this.caseFilesRepository.create({
      ...caseFileData,
      subject: subject
    });

    let usersToAssign: User[] = [];
    if (caseFileData.userId?.length) {
      for (const id of caseFileData.userId) {
        const user = await this.GetUserOrFail(usersRepository, id);
        usersToAssign.push(user);
      }
    } else {
      usersToAssign.push(loggedUser); 
    }

    newCaseFile.users = usersToAssign;

    if (!newCaseFile.caseStatus) newCaseFile.caseStatus = 'activo';
    if (!newCaseFile.statusColor) newCaseFile.statusColor = 'green';

    const savedCaseFile = await this.caseFilesRepository.save(newCaseFile);

    // Asociar autoridades si se proporcionan
    if (caseFileData.authorityIds && caseFileData.authorityIds.length > 0) {
      for (const authorityId of caseFileData.authorityIds) {
        const authority = await this.authorityRepository.findOne({ where: { id: authorityId } });
        if (authority) {
          // Actualizar la autoridad para asociarla con este expediente
          authority.caseFile = savedCaseFile;
          await this.authorityRepository.save(authority);
        }
      }
    }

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
    if (assigneeIds.length === 0) throw new BadRequestException('Debe proporcionar al menos un ID de usuario para asignar.');


    const assigneeUsers: User[] = [];
    for (const assigneeId of assigneeIds) {
      const assigneeUser = await this.userRepository.findOne({
        where: { id: assigneeId },
        relations: ['role']
      });

      if (!assigneeUser) throw new NotFoundException(`Usuario con ID ${assigneeId} no encontrado.`);    

      assigneeUsers.push(assigneeUser);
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
    usersRepository: Repository<User>,
    requisitosNames: string[] = [],      
    documentosApoyoNames: string[] = []  
    ): Promise<{ caseFile: CaseFile; created: boolean }> {

  const result = await this.FindOrCreateCasefile(caseFileData, userPayload, usersRepository);
  const savedCaseFile = result.caseFile;

  for (const [index, file] of requirementFiles.entries()) {
    const customName = requisitosNames[index] || `Requisito ${index + 1}`;
    
    const uploadedFile = await this.filesService.UploadFile(file, savedCaseFile.caseNumber);
    const document = await this.documentsService.CreateWithType({
      caseFile: savedCaseFile,
      documentTypeName: 'Tareas',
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
    
    const uploadedFile = await this.filesService.UploadFile(file, savedCaseFile.caseNumber);
    const document = await this.documentsService.CreateWithType({
      caseFile: savedCaseFile,
      documentTypeName: 'Documentos de Apoyo',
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
    const count = await this.caseFilesRepository
      .createQueryBuilder('caseFile')
      .innerJoin('caseFile.users', 'user')
      .where('user.id = :userId', { userId })
      .getCount();

    return count;
  }


  async GetPendingTasksCountByUser(userId: number): Promise<number> {
    const count = await this.taskRepository
      .createQueryBuilder('task')
      .innerJoin('task.statusTask', 'statusTask')
      .where('task.assignedTo = :userId', { userId })
      .andWhere('statusTask.name IN (:...statuses)', { statuses: ['Asignada', 'En revisión'] })
      .getCount();

    return count;
  }

 
  async GetDashboardCounts(userId: number): Promise<{ totalCases: number; pendingTasks: number }> {
    const [totalCases, pendingTasks] = await Promise.all([
      this.GetCasesCountByUser(userId),
      this.GetPendingTasksCountByUser(userId)
    ]);

    return {
      totalCases,
      pendingTasks
    };
  }

  async GetDocumentsByCaseFileId(caseFileId: number) {
    return await this.documentsService.findByCaseFile(caseFileId);
  }


}
