import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentsService } from './document.service';
import { DocumentsController } from './document.controller';
import { Document } from './document.entity';
import { DocumentType } from '../document-type/document-type.entity';
import { TasksModule } from '../task/task.module';
import { CaseFilesModule } from '../case-file/case-file.module';
import { FilesService } from '../file/file.service';
import { FilesModule } from '../file/file.module'; 

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Document,
      DocumentType
    ]),
    
    FilesModule,
    forwardRef(() => TasksModule),
    forwardRef(() => CaseFilesModule),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService, FilesService],
  exports: [TypeOrmModule, DocumentsService],
})
export class DocumentsModule {}