import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateCaseFileExtraInfoDto {
  @ApiPropertyOptional({ description: 'Honorarios', example: 'Pagado 50%, resta 50%' })
  @IsOptional()
  @IsString()
  fees?: string;

  @ApiPropertyOptional({ description: 'Actos pendientes de cumplimiento', example: 'Entrega de documentos' })
  @IsOptional()
  @IsString()
  pendingActs?: string;

  @ApiPropertyOptional({ description: 'Datos de identificación del juicio', example: 'JUZ123-456' })
  @IsOptional()
  @IsString()
  identificationData?: string;

  @ApiPropertyOptional({ description: 'Actos impugnados', example: 'Resolución 17-24' })
  @IsOptional()
  @IsString()
  challengedActs?: string;

  @ApiPropertyOptional({ description: 'Firma', example: 'Cliente / Geo abogado' })
  @IsOptional()
  @IsString()
  signature?: string;
}
