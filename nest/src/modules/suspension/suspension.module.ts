import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SuspensionsService } from './suspension.service';
import { SuspensionsController } from './suspension.controller';
import { Suspension } from './suspension.entity';
import { Document } from '../document/document.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Suspension, Document])],
  controllers: [SuspensionsController],
  providers: [SuspensionsService],
  exports: [SuspensionsService]
})
export class SuspensionsModule {}