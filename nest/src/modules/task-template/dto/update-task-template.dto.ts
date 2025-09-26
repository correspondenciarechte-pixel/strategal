import { PartialType } from '@nestjs/mapped-types';
import { TaskTemplateDto } from './task-template.dto';

export class UpdateTaskTemplateDto extends PartialType(TaskTemplateDto) {}
