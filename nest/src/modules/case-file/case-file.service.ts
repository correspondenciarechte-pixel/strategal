import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CaseFile } from './case-file.entity';
import { CreateCaseFileDto } from './dto/case-file.dto';
import { User } from '../users/users.entity';
import { PayloadDto } from '../user-access-tokens/dto/payload.dto';

@Injectable()
export class CaseFilesService {
  constructor(
    @InjectRepository(CaseFile)
    private caseFilesRepository: Repository<CaseFile>,
  ) {}

  async create(data: CreateCaseFileDto): Promise<CaseFile> {
  const newCaseFile = this.caseFilesRepository.create(data);
  return this.caseFilesRepository.save(newCaseFile);
}


  async findAll(): Promise<CaseFile[]> {
    return this.caseFilesRepository.find({
      relations: [
        'client',
        'lawyer',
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
        'lawyer',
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


    async createCasefile(
    caseFileData: CreateCaseFileDto,
    userPayload: PayloadDto,
    usersRepository: Repository<User>
  ): Promise<CaseFile> {
    const user = await usersRepository.findOne({
      where: { id: userPayload.id },
      relations: ['role', 'rolesMapping'],
    });

    if (!user) {
      throw new UnauthorizedException(`Usuario con ID ${userPayload.id} no encontrado`);
    }

    const rolesAutorizados = ['Gerente', 'Socio', 'SuperAdmin', 'Admin'];
    const userRoleName = user.role?.name || user.rolesMapping?.principalType;

    if (!rolesAutorizados.includes(userRoleName)) {
      throw new ForbiddenException('No tienes autorización para crear expedientes.');
    }

    const existingCaseFile = await this.caseFilesRepository.findOne({
      where: {
        caseNumber: caseFileData.caseNumber,
        module: caseFileData.module,
      },
    });

    if (existingCaseFile) {
      return existingCaseFile;
    }

    const newCaseFile = this.caseFilesRepository.create(caseFileData);

    newCaseFile.user = user;


    if (!newCaseFile.caseStatus) newCaseFile.caseStatus = 'activo';
    if (!newCaseFile.statusColor) newCaseFile.statusColor = 'green';

    return this.caseFilesRepository.save(newCaseFile);
  }

async findOrCreateCasefile(
  caseFileData: CreateCaseFileDto,
  userPayload: PayloadDto,
  usersRepository: Repository<User>
): Promise<{ caseFile: CaseFile; created: boolean }> {


  const loggedUser = await usersRepository.findOne({
    where: { id: userPayload.id },
    relations: ['role', 'rolesMapping'],
  });

  if (!loggedUser) {
    throw new UnauthorizedException(`Usuario con ID ${userPayload.id} no encontrado`);
  }

  const rolesAutorizados = ['Gerente', 'Socio', 'SuperAdmin', 'Admin'];
  const userRoleName = loggedUser.role?.name || loggedUser.rolesMapping?.principalType;
  

  if (!rolesAutorizados.includes(userRoleName)) {
    throw new ForbiddenException('No tienes autorización para crear expedientes.');
  }
  
  
  let assignedUser = loggedUser; 

  if (caseFileData.userId) {
    
    const targetUser = await usersRepository.findOne({
      where: { id: caseFileData.userId },
      relations: ['role', 'rolesMapping'],
    });

    if (!targetUser) {
      throw new NotFoundException(`Usuario con ID ${caseFileData.userId} no encontrado`);
    }

    

    assignedUser = targetUser; 
  }


  const existingCaseFile = await this.caseFilesRepository.findOne({
    where: {
      caseNumber: caseFileData.caseNumber,
      module: caseFileData.module,
    },
  });

  if (existingCaseFile) {
    return { caseFile: existingCaseFile, created: false };
  }

  const newCaseFile = this.caseFilesRepository.create(caseFileData);
  
  newCaseFile.user = assignedUser; 
  

  if (!newCaseFile.caseStatus) newCaseFile.caseStatus = 'activo';
  if (!newCaseFile.statusColor) newCaseFile.statusColor = 'green';

  const savedCaseFile = await this.caseFilesRepository.save(newCaseFile);
  
  

  return { caseFile: savedCaseFile, created: true };
}
}