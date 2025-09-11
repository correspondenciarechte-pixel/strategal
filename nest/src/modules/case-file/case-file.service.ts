import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException, BadRequestException,} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CaseFile } from './case-file.entity';
import { CreateCaseFileDto } from './dto/case-file.dto';
import { User } from '../users/users.entity';
import { PayloadDto } from '../user-access-tokens/dto/payload.dto';
import { RoleService } from '../role/role.service';

@Injectable()
export class CaseFilesService {
  constructor(
    @InjectRepository(CaseFile)
    private caseFilesRepository: Repository<CaseFile>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private rolesService: RoleService,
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


    async createCasefile(
    caseFileData: CreateCaseFileDto,
    userPayload: PayloadDto,
    usersRepository: Repository<User>
  ): Promise<CaseFile> {
    const user = await usersRepository.findOne({
      where: { id: userPayload.id },
      relations: ['role', 'roleMapping'],
    });

    if (!user) {
      throw new UnauthorizedException(`Usuario con ID ${userPayload.id} no encontrado`);
    }
    const rolesAutorizados = ['Gerente', 'Socio', 'Administración y tesorería'];
    const userRoleName = user.role?.name || user.roleMapping?.principalType;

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

    if (!newCaseFile.caseStatus) newCaseFile.caseStatus = 'activo';
    if (!newCaseFile.statusColor) newCaseFile.statusColor = 'green';

    return this.caseFilesRepository.save(newCaseFile);
  }

  async findOrCreateCasefile(
    caseFileData: CreateCaseFileDto,
    userPayload: PayloadDto,
    usersRepository: Repository<User>
  ): Promise<{ caseFile: CaseFile; created: boolean }> {
    const user = await usersRepository.findOne({
      where: { id: userPayload.id },
      relations: ['role', 'roleMapping'],
    });

    if (!user) {
      throw new UnauthorizedException(`Usuario con ID ${userPayload.id} no encontrado`);
    }

    const rolesAutorizados = ['Gerente', 'Socio', 'Administración y tesorería'];
    const userRoleName = user.role?.name || user.roleMapping?.principalType;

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
      return { caseFile: existingCaseFile, created: false };
    }

    const newCaseFile = this.caseFilesRepository.create(caseFileData);
        
    if (!newCaseFile.caseStatus) newCaseFile.caseStatus = 'activo';
    if (!newCaseFile.statusColor) newCaseFile.statusColor = 'green';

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

    // Validación de permisos. El nivel de acceso del asignador debe ser mayor que el del asignado.
    if (assignerUser.role.accessLevel < assigneeUser.role.accessLevel) {
      throw new ForbiddenException('No tiene los permisos suficientes para asignar este expediente a este usuario.');
    }

    // Asignar el expediente y guardar
    caseFile.user = assigneeUser;
    caseFile.lastUpdateDate = new Date();
    return this.caseFilesRepository.save(caseFile);
  }
}
