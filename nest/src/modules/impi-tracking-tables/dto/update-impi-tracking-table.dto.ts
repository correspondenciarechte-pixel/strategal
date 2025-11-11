import { PartialType } from '@nestjs/swagger';
import { CreateImpiTrackingTableDto } from './create-impi-tracking-table.dto';

export class UpdateImpiTrackingTableDto extends PartialType(CreateImpiTrackingTableDto) {}

