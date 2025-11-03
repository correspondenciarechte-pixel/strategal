import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskTemplate } from './task-template.entity';
import { TaskTemplateService } from './task-template.service';
import { TaskTemplateController } from './task-template.controller';

@Module({
  imports: [TypeOrmModule.forFeature([TaskTemplate])],
  providers: [TaskTemplateService],
  controllers: [TaskTemplateController],
})
export class TaskTemplateModule {}
