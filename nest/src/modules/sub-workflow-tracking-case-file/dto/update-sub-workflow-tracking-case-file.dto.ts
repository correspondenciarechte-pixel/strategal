import { PartialType } from '@nestjs/swagger';
import { CreateSubWorkflowTrackingCaseFileDto } from './create-sub-workflow-tracking-case-file.dto';


export class UpdateSubWorkflowTrackingCaseFileDto extends PartialType(CreateSubWorkflowTrackingCaseFileDto) {}

