import { PartialType } from '@nestjs/swagger';
import { TaskTemplateDto } from './task-template.dto';

export class UpdateTaskTemplateDto extends PartialType(TaskTemplateDto) {}
