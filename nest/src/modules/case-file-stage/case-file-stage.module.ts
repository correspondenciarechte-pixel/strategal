import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaseFileStagesService } from './case-file-stage.service';
import { CaseFileStagesController } from './case-file-stage.controller';
import { CaseFileStage } from './case-file-stage.entity';
import { Document } from '../document/document.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CaseFileStage, Document])],
  controllers: [CaseFileStagesController],
  providers: [CaseFileStagesService],
  exports: [CaseFileStagesService]
})
export class CaseFileStagesModule {}