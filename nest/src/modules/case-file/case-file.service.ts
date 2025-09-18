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


  private async GetUserOrFail(usersRepository: Repository<User>, id: number): Promise<User> {
    const user = await usersRepository.findOne({
      where: { id },
      relations: ['role', 'roleMapping'],
    });
    if (!user) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    return user;
  }

  private CheckUserRoles(user: User) {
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

    const loggedUser = await this.GetUserOrFail(usersRepository, userPayload.id);
    this.CheckUserRoles(loggedUser);

    const existingCaseFile = await this.caseFilesRepository.findOne({
      where: { caseNumber: caseFileData.caseNumber, module: caseFileData.module },
    });

    if (existingCaseFile) {
      return { caseFile: existingCaseFile, created: false };
    }

    const newCaseFile = this.caseFilesRepository.create(caseFileData);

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
}
