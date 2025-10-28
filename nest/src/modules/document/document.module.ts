import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentsService } from './document.service';
import { DocumentsController } from './document.controller';
import { Document } from './document.entity';
import { DocumentType } from '../document-type/document-type.entity';
import { FilesModule } from '../file/file.module'; 

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Document,
      DocumentType
    ]),
     forwardRef(() => FilesModule),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [TypeOrmModule, DocumentsService],
})
export class DocumentsModule {}