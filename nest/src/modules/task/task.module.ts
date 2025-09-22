import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TasksService } from './task.service';
import { TasksController } from './task.controller';
import { Task } from './task.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { StatusTask } from '../status-task/status-task.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task, CaseFile, User, StatusTask]),
    UserAccessTokensModule
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService]
})
export class TasksModule {}
