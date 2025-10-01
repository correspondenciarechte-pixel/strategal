import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { TasksService } from './task.service';
import { TasksController } from './task.controller';
import { CaseFilesModule } from '../case-file/case-file.module';
import { UsersModule } from '../users/users.module';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { FilesModule } from '../file/file.module';
import { DocumentsModule } from '../document/document.module';
import { FilesService } from '../file/file.service';
import { DocumentsService } from '../document/document.service';
import { Task } from './task.entity';
import { StatusTask } from '../status-task/status-task.entity';
import { Priority } from '../priority/priority.entity';
import { Instructions } from '../instructions/instructions.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Task,
      StatusTask,
      Priority,
      Instructions
    ]),
    MulterModule.register(FilesService.GetMulterConfigStatic()),
    UserAccessTokensModule,
    FilesModule,
    forwardRef(() => DocumentsModule),
    forwardRef(() => CaseFilesModule),
    forwardRef(() => UsersModule),
  ],
  controllers: [TasksController],
  providers: [TasksService, DocumentsService, FilesService],
  exports: [TypeOrmModule, TasksService],
})
export class TasksModule {}