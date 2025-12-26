import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaseFilesService } from './case-file.service';
import { CaseFilesController } from './case-file.controller';
import { CaseFile } from './case-file.entity';
import { CaseFileRequirement } from './case-file-requirement.entity';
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
import { SubWorkflowTrackingCaseFile } from '../sub-workflow-tracking-case-file/entities/sub-workflow-tracking-case-file.entity';
import { SubWorkflowTableChange } from '../sub-workflow-tracking-case-file/entities/sub-workflow-table-change.entity';
import { Document } from '../document/document.entity';
import { File } from '../file/file.entity';
import { Instructions } from '../instructions/instructions.entity';
import { TaskComments } from '../task-comments/task-comments.entity';
import { Room } from '../rooms/room.entity';
import { CaseFileExtraInfo } from './entities/case-file-extra-info.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CaseFile,
      CaseFileRequirement,
      Subject,
      Authority,
      Client,
      TrackingCaseFile,
      SubWorkflowTrackingCaseFile,
      SubWorkflowTableChange,
      Document,
      File,
      Instructions,
      TaskComments,
      Room,
      CaseFileExtraInfo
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
