import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TasksService } from './task.service';
import { TasksController } from './task.controller';
import { Task } from './task.entity';
import { CaseFilesModule } from '../case-file/case-file.module';
import { UsersModule } from '../users/users.module';
import { DocumentsModule } from '../document/document.module';
import { RequirementsModule } from '../requirement/requirement.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Task]),
    CaseFilesModule,
    UsersModule,
    DocumentsModule,
    RequirementsModule, 
    forwardRef(() => DocumentsModule),
  ],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TypeOrmModule, TasksService],
})
export class TasksModule {}