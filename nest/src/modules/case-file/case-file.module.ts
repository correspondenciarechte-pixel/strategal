import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaseFilesService } from './case-file.service';
import { CaseFilesController } from './case-file.controller';
import { CaseFile } from './case-file.entity';
import { Document } from '../document/document.entity';
import { Task } from '../task/task.entity';
import { LegalTerm } from '../legal-term/legal-term.entity';
import { Alert } from '../alert/alert.entity';
import { Communication } from '../communication/communication.entity';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';
import { CorporateControl } from '../corporate-control/corporate-control.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module'; 
import { User } from '../users/users.entity';
import { Role } from '../role/role.entity';
import { RoleModule } from '../role/role.module';
import { CaseFileRequirement } from './case-file-requirement.entity';
import { FilesModule } from '../file/file.module';
import { DocumentsModule } from '../document/document.module';
import { File } from '../file/file.entity';
import { StatusTask } from '../status-task/status-task.entity';
import { AlertModule } from '../alert/alert.module';
import { TasksModule } from '../task/task.module';import { Subject } from '../subject/subject.entity';
import { Authority } from '../authority/authority.entity';


@Module({
  imports: [
    TypeOrmModule.forFeature([
      CaseFile,
      Task,
      LegalTerm,
      Alert,
      Communication,
      TjajalCompliance,
      ImpiCaseFile,
      CorporateControl,
      User,
      Role,
      CaseFileRequirement,
      File,
      StatusTask,,
      Subject,
      Authority
    ]),
    UserAccessTokensModule,
    RoleModule,
    FilesModule,
    forwardRef(() => DocumentsModule),
    forwardRef(() => TasksModule),
    AlertModule,
  ],
  controllers: [CaseFilesController],
  providers: [CaseFilesService],
  exports: [TypeOrmModule, CaseFilesService],
})
export class CaseFilesModule {}
