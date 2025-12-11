import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subject } from './subject.entity';
import { SubjectService } from './subject.service';
import { SubjectController } from './subject.controller';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';


@Module({
  imports: [TypeOrmModule.forFeature([Subject, TrackingHeader])],
  controllers: [SubjectController],
  providers: [SubjectService],
  exports: [SubjectService],
})
export class SubjectModule {}
