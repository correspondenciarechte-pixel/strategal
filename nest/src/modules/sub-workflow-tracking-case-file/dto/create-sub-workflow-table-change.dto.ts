import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min, IsOptional } from 'class-validator';

export class CreateSubWorkflowTableChangeDto {
  @ApiProperty({ description: 'ID del expediente (CaseFile)', example: 1 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  caseFileId: number;

  @ApiProperty({ description: 'ID de la tabla de origen (opcional, para cambios entre tablas)', example: 1, required: false })
  @Transform(({ value }) => value ? parseInt(value, 10) : undefined)
  @IsInt()
  @Min(1)
  @IsOptional()
  fromTrackingTableId?: number;

  @ApiProperty({ description: 'ID de la tabla de destino', example: 1 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  toTrackingTableId: number;

  @ApiProperty({ description: 'ID del header de origen (opcional)', example: 1, required: false })
  @Transform(({ value }) => value ? parseInt(value, 10) : undefined)
  @IsInt()
  @Min(1)
  @IsOptional()
  fromTrackingHeaderId?: number;

  @ApiProperty({ description: 'ID del header de destino (opcional)', example: 1, required: false })
  @Transform(({ value }) => value ? parseInt(value, 10) : undefined)
  @IsInt()
  @Min(1)
  @IsOptional()
  toTrackingHeaderId?: number;

  @ApiProperty({ description: 'Nombre de la tabla de origen (opcional)', example: 'Tabla de seguimiento IMPI', required: false })
  @IsString()
  @MaxLength(150)
  @IsOptional()
  fromTableName?: string;

  @ApiProperty({ description: 'Nombre de la tabla de destino', example: 'Tabla de seguimiento general' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  toTableName: string;

  @ApiProperty({ description: 'Nombre del header de origen (opcional)', example: 'Signo distintivo', required: false })
  @IsString()
  @MaxLength(255)
  @IsOptional()
  fromHeaderName?: string;

  @ApiProperty({ description: 'Comentarios sobre el cambio', example: 'Movido de tabla IMPI a tabla general', required: false })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  comments?: string;
}

