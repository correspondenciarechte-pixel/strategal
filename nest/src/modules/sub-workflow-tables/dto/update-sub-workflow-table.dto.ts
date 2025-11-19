import { PartialType } from '@nestjs/swagger';
import { CreateSubWorkflowTableDto } from './create-sub-workflow-table.dto';

export class UpdateSubWorkflowTableDto extends PartialType(CreateSubWorkflowTableDto) {}

