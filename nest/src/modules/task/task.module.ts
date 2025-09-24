import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TasksService } from './task.service';
import { TasksController } from './task.controller';
import { Task } from './task.entity';
import { CaseFilesModule } from '../case-file/case-file.module';
import { User, UsersModule } from '../users/users.module';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { StatusTask } from '../status-task/status-task.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { Priority } from '../priority/priority.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task, CaseFile, User, StatusTask, Priority]),
    CaseFilesModule,
    UsersModule,
    UserAccessTokensModule,
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}