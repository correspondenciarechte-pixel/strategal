import { PartialType } from '@nestjs/swagger';
import { CreateImpiTrackingCaseFileDto } from './create-impi-tracking-case-file.dto';

/**
 * ✅ Jarabesoft Standard: DTO para actualizar configuraciones de seguimiento por expediente IMPI
 */
export class UpdateImpiTrackingCaseFileDto extends PartialType(CreateImpiTrackingCaseFileDto) {}

