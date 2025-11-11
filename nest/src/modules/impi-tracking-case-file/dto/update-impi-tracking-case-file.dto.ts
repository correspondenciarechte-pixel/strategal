import { PartialType } from '@nestjs/swagger';
import { CreateImpiTrackingCaseFileDto } from './create-impi-tracking-case-file.dto';


export class UpdateImpiTrackingCaseFileDto extends PartialType(CreateImpiTrackingCaseFileDto) {}

