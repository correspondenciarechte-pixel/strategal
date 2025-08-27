import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequirementsService } from './requirement.service';
import { RequirementsController } from './requirement.controller';
import { Requirement } from './requirement.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Requirement])],
  controllers: [RequirementsController],
  providers: [RequirementsService],
  exports: [RequirementsService]
})
export class RequirementsModule {}