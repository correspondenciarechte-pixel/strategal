import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { TasksService } from './task.service';
import { TasksController } from './task.controller';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { FilesModule } from '../file/file.module';
import { DocumentsModule } from '../document/document.module';
import { FilesService } from '../file/file.service';
import { Task } from './task.entity';
import { StatusTask } from '../status-task/status-task.entity';
import { Priority } from '../priority/priority.entity';
import { Instructions } from '../instructions/instructions.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { User } from '../users/users.entity';
import { Document } from '../document/document.entity';
import { File } from '../file/file.entity';
import { DocumentType } from '../document-type/document-type.entity';
import { AlertModule } from '../alert/alert.module';
import { TaskComments } from '../task-comments/task-comments.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Task,
      StatusTask,
      Priority,
      Instructions,
      CaseFile,
      User,
      Document,
      File,
      DocumentType,
      TaskComments
    ]),
    MulterModule.register(FilesService.GetMulterConfigStatic()),
    UserAccessTokensModule,
    FilesModule,
    DocumentsModule,
    AlertModule,
  ],
  controllers: [TasksController],
  providers: [TasksService, FilesService],
  exports: [TypeOrmModule, TasksService],
})
export class TasksModule {}