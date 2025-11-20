import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
// ScheduleModule ya está importado globalmente en app.module
import { OverdueCasesService } from './overdue-cases.service';
import { OverdueCasesController } from './overdue-cases.controller';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { AlertModule } from '../alert/alert.module';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';
import { SubWorkflowTrackingCaseFile } from '../sub-workflow-tracking-case-file/entities/sub-workflow-tracking-case-file.entity';
import { TrackingCaseFile } from '../TrackingCaseFile/entities/tracking-case-file.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';
import { Task } from '../task/task.entity';
import { NonWorkingDay } from '../non-working-day/non-working-day.entity';
import { StatusTask } from '../status-task/status-task.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CaseFile,
      SubWorkflowTrackingCaseFile,
      TrackingCaseFile,
      SubWorkflowHeader,
      TrackingHeader,
      Task,
      NonWorkingDay,
      StatusTask,
      User,
    ]),
    UserAccessTokensModule,
    AlertModule,
  ],
  controllers: [OverdueCasesController],
  providers: [OverdueCasesService],
  exports: [OverdueCasesService],
})
export class OverdueCasesModule {}

