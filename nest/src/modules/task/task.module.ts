import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { TasksService } from './task.service';
import { TasksController } from './task.controller';
import { Task } from './task.entity';
import { CaseFilesModule } from '../case-file/case-file.module';
import { UsersModule } from '../users/users.module';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { StatusTask } from '../status-task/status-task.entity';
import { FilesModule } from '../file/file.module';
import { DocumentsModule } from '../document/document.module';
import { FilesService } from '../file/file.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task, StatusTask]),
    MulterModule.register(FilesService.GetMulterConfigStatic()),
    UsersModule,
    UserAccessTokensModule,
    FilesModule,
    forwardRef(() => CaseFilesModule),
    forwardRef(() => DocumentsModule),
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TypeOrmModule, TasksService],
})
export class TasksModule {}