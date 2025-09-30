import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentsService } from './document.service';
import { DocumentsController } from './document.controller';
import { Document } from './document.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { Promotion } from '../promotion/promotion.entity';
import { Appeal } from '../appeal/appeal.entity';
import { Suspension } from '../suspension/suspension.entity';
import { CaseFileStage } from '../case-file-stage/case-file-stage.entity';
import { File } from '../file/file.entity';
import { TasksModule } from '../task/task.module';
import { CaseFilesModule } from '../case-file/case-file.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Document,
      CaseFile,
      Promotion,
      Appeal,
      Suspension,
      CaseFileStage,
      File,
    ]),
    forwardRef(() => TasksModule),
    forwardRef(() => CaseFilesModule),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [TypeOrmModule, DocumentsService],
})
export class DocumentsModule {}