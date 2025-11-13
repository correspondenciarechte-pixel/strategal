import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaseFilesService } from './case-file.service';
import { CaseFilesController } from './case-file.controller';
import { CaseFile } from './case-file.entity';
import { CaseFileRequirement } from './case-file-requirement.entity';
import { LegalTerm } from '../legal-term/legal-term.entity';
import { Communication } from '../communication/communication.entity';
import { TjajalCompliance } from '../tjajal-compliance/tjajal-compliance.entity';
import { ImpiCaseFile } from '../impi-case-file/impi-case-file.entity';
import { CorporateControl } from '../corporate-control/corporate-control.entity';
import { Subject } from '../subject/subject.entity';
import { Authority } from '../authority/authority.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module'; 
import { RoleModule } from '../role/role.module';
import { FilesModule } from '../file/file.module';
import { DocumentsModule } from '../document/document.module';
import { AlertModule } from '../alert/alert.module';
import { TasksModule } from '../task/task.module';
import { UsersModule } from '../users/users.module';
import { ClientsModule } from '../client/client.module';
import { Client } from '../client/client.entity';
import { TrackingCaseFile } from '../TrackingCaseFile/entities/tracking-case-file.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CaseFile,
      CaseFileRequirement,
      LegalTerm,
      Communication,
      TjajalCompliance,
      ImpiCaseFile,
      CorporateControl,
      Subject,
      Authority,
      Client,
      TrackingCaseFile
    ]),
    
    UserAccessTokensModule,
    RoleModule,
    FilesModule,
    DocumentsModule,
    AlertModule,
    TasksModule, 
    UsersModule,
    ClientsModule
  ],
  controllers: [CaseFilesController],
  providers: [CaseFilesService],
  exports: [TypeOrmModule, CaseFilesService],
})
export class CaseFilesModule {}
