import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrackingCaseFilesController } from './tracking-case-file.controller';
import { TrackingCaseFilesService } from './tracking-case-file.service';
import { TrackingCaseFile } from './entities/tracking-case-file.entity';
import { TrackingHeader } from './entities/tracking-header.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { DocumentsModule } from '../document/document.module';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { OverdueCasesModule } from '../overdue-cases/overdue-cases.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { TrackingCaseFileSubscriber } from './tracking-case-file.subscriber';

@Module({
  imports: [
    TypeOrmModule.forFeature([TrackingCaseFile, TrackingHeader, CaseFile]),
    DocumentsModule,
    UserAccessTokensModule,
    EventEmitterModule,
    OverdueCasesModule,
  ],
  controllers: [TrackingCaseFilesController],
  providers: [TrackingCaseFilesService, TrackingCaseFileSubscriber,],
  exports: [TrackingCaseFilesService, TypeOrmModule],
})
export class TrackingCaseFilesModule {}
