import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentsService } from './document.service';
import { DocumentsController } from './document.controller';
import { Document } from './document.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { File } from '../file/file.entity';
import { DocumentType } from '../document-type/document-type.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Document,
      CaseFile,
      File,
      DocumentType,
    ]),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [TypeOrmModule, DocumentsService],
})
export class DocumentsModule {}