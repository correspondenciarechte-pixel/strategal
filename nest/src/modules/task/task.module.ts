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
import { FilesModule } from '../file/file.module';
import { DocumentsModule } from '../document/document.module';
import { MulterModule } from '@nestjs/platform-express';
import { FilesService } from '../file/file.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task, CaseFile, User, StatusTask]),
    MulterModule.register(FilesService.GetMulterConfigStatic()),
    CaseFilesModule,
    UsersModule,
    UserAccessTokensModule,
    FilesModule,
    DocumentsModule,
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}