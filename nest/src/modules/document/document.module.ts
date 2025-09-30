import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentsService } from './document.service';
import { DocumentsController } from './document.controller';
import { Document } from './document.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { File } from '../file/file.entity';
import { TasksModule } from '../task/task.module';
import { CaseFilesModule } from '../case-file/case-file.module';
import { DocumentType } from '../document-type/document-type.entity';
import { FilesService } from '../file/file.service';
import { User } from '../users/users.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Document,
      CaseFile,
      File,
      DocumentType,
      User,
    ]),
    forwardRef(() => TasksModule),
    forwardRef(() => CaseFilesModule),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService, FilesService],
  exports: [TypeOrmModule, DocumentsService],
})
export class DocumentsModule {}