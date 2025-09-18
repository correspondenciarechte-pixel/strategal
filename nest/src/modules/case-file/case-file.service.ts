import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException, BadRequestException,} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CaseFile } from './case-file.entity';
import { CreateCaseFileDto } from './dto/case-file.dto';
import { User } from '../users/users.entity';
import { PayloadDto } from '../user-access-tokens/dto/payload.dto';
import { RoleService } from '../role/role.service';
import { FilesService } from '../file/file.service';
import { Document } from '../document/document.entity';
import { DocumentsService } from '../document/document.service';
import { File } from '../file/file.entity';
import { CaseFileRequirement } from './case-file-requirement.entity';


@Injectable()
export class CaseFilesService {
  constructor(
    @InjectRepository(CaseFile)
    private caseFilesRepository: Repository<CaseFile>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private rolesService: RoleService,
    private filesService: FilesService,
    // private filesRepository: Repository<File>,
    private documentsService: DocumentsService,
    @InjectRepository(CaseFileRequirement)
    private caseFileRequirementRepo: Repository<CaseFileRequirement>,
    
  ) {}

  async create(data: CreateCaseFileDto): Promise<CaseFile> {
  const newCaseFile = this.caseFilesRepository.create(data);
  return this.caseFilesRepository.save(newCaseFile);
}

roles
  async findAll(): Promise<CaseFile[]> {
    return this.caseFilesRepository.find({
      relations: [
        'client',
        'user', 
        'stages',
        'promotions',
        'appeals',
        'suspensions',
        'documents',
        'tasks',
        'legalTerms',
        'alerts',
        'communications',
        'tjajalCompliances',
        'impiCaseFiles',
        'corporateControls',
      ],
    });
  }

  async findOne(id: number): Promise<CaseFile> {
    const caseFile = await this.caseFilesRepository.findOne({
      where: { id },
      relations: [
        'client',
        'user', 
        'stages',
        'promotions',
        'appeals',
        'suspensions',
        'documents',
        'tasks',
        'legalTerms',
        'alerts',
        'communications',
        'tjajalCompliances',
        'impiCaseFiles',
        'corporateControls',
      ],
    });
    if (!caseFile) {
      throw new NotFoundException(`CaseFile with ID ${id} not found`);
    }
    return caseFile;
  }

  async update(id: number, data: Partial<CaseFile>): Promise<CaseFile> {
    const caseFile = await this.findOne(id);
    this.caseFilesRepository.merge(caseFile, data);
    return this.caseFilesRepository.save(caseFile);
  }

  async remove(id: number): Promise<void> {
    const result = await this.caseFilesRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`CaseFile with ID ${id} not found`);
    }
  }

  private async getUserOrFail(usersRepository: Repository<User>, id: number): Promise<User> {
    const user = await usersRepository.findOne({
      where: { id },
      relations: ['role', 'roleMapping'],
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

  async FindOrCreateCasefile(
  caseFileData: CreateCaseFileDto,
  userPayload: PayloadDto,
  usersRepository: Repository<User>
): Promise<{ caseFile: CaseFile; created: boolean }> {

  const loggedUser = await this.getUserOrFail(usersRepository, userPayload.id);
  this.checkUserRoles(loggedUser);

  const existingCaseFile = await this.caseFilesRepository.findOne({
    where: { caseNumber: caseFileData.caseNumber, module: caseFileData.module },
  });

  if (existingCaseFile) {
    return { caseFile: existingCaseFile, created: false };
  }

  const { userId, ...caseFileFields } = caseFileData; 
  const newCaseFile = this.caseFilesRepository.create({
    ...caseFileFields, 
    caseStatus: 'activo',
    statusColor: 'green'
  });

  let usersToAssign: User[] = [];
  if (userId?.length) {
    for (const id of userId) {
      const user = await this.getUserOrFail(usersRepository, id);
      usersToAssign.push(user);
    }
  } else {
    usersToAssign.push(loggedUser); 
  }

  newCaseFile.users = usersToAssign;

  const savedCaseFile = await this.caseFilesRepository.save(newCaseFile);

  return { caseFile: savedCaseFile, created: true };
}

  async AssignCaseFile(id: number, assignerId: number, assigneeId: number): Promise<CaseFile> {
    const caseFile = await this.findOne(id);
    if (!caseFile) {
      throw new NotFoundException(`Expediente con ID ${id} no encontrado.`);
    }

    const assignerUser = await this.userRepository.findOne({
      where: { id: assignerId },
      relations: ['role']
    });

    const assigneeUser = await this.userRepository.findOne({
      where: { id: assigneeId },
      relations: ['role']
    });

    if (!assignerUser || !assigneeUser) {
      throw new NotFoundException('Uno de los usuarios no fue encontrado.');
    }

    if (assignerUser.role.accessLevel < assigneeUser.role.accessLevel) {
      throw new ForbiddenException('No tiene los permisos suficientes para asignar este expediente a este usuario.');
    }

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


}
