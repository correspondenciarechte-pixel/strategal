import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppealsService } from './appeal.service';
import { AppealsController } from './appeal.controller';
import { Appeal } from './appeal.entity';
import { Document } from '../document/document.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Appeal, Document])],
  controllers: [AppealsController],
  providers: [AppealsService],
  exports: [AppealsService]
})
export class AppealsModule {}