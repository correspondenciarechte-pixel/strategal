import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubWorkflowTrackingCaseFileController } from './sub-workflow-tracking-case-file.controller';
import { SubWorkflowTrackingCaseFileService } from './sub-workflow-tracking-case-file.service';
import { SubWorkflowTrackingCaseFile } from './entities/sub-workflow-tracking-case-file.entity';
import { SubWorkflowTableChange } from './entities/sub-workflow-table-change.entity';
import { SubWorkflowTable } from '../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { DocumentsModule } from '../document/document.module';
import { FilesModule } from '../file/file.module';
import { OverdueCasesModule } from '../overdue-cases/overdue-cases.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SubWorkflowTrackingCaseFile,
      SubWorkflowTableChange,
      SubWorkflowTable,
      SubWorkflowHeader,
      TrackingHeader,
      CaseFile,
      User,
    ]),
    UserAccessTokensModule,
    DocumentsModule,
    FilesModule,
    OverdueCasesModule,
  ],
  controllers: [SubWorkflowTrackingCaseFileController],
  providers: [SubWorkflowTrackingCaseFileService],
  exports: [SubWorkflowTrackingCaseFileService],
})
export class SubWorkflowTrackingCaseFileModule {}

