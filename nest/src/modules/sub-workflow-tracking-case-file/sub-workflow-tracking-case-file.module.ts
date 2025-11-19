import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubWorkflowTrackingCaseFileController } from './sub-workflow-tracking-case-file.controller';
import { SubWorkflowTrackingCaseFileService } from './sub-workflow-tracking-case-file.service';
import { SubWorkflowTrackingCaseFile } from './entities/sub-workflow-tracking-case-file.entity';
import { SubWorkflowStatus } from './entities/sub-workflow-status.entity';
import { SubWorkflowTable } from '../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([SubWorkflowTrackingCaseFile, SubWorkflowStatus, SubWorkflowTable, SubWorkflowHeader]),
    UserAccessTokensModule,
  ],
  controllers: [SubWorkflowTrackingCaseFileController],
  providers: [SubWorkflowTrackingCaseFileService],
  exports: [SubWorkflowTrackingCaseFileService],
})
export class SubWorkflowTrackingCaseFileModule {}

