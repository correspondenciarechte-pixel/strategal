import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateSubWorkflowHeaderDto {
  @ApiProperty({ description: 'Identificador de la tabla de sub-workflow asociada', example: 1 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  trackingTableId: number;

  @ApiProperty({ description: 'Clave interna del campo', example: 'caseFileNumber' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fieldKey: string;

  @ApiProperty({ description: 'Etiqueta visible del header', example: 'Expediente' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  headerLabel: string;

  @ApiProperty({ description: 'Orden de despliegue', example: 1, required: false, default: 0 })
  @IsOptional()
  @Transform(({ value }) => value !== undefined ? parseInt(value, 10) : 0)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @ApiProperty({ description: 'Indica si el header debe mostrarse', example: true, required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean = true;

  @ApiProperty({ description: 'Tipo de dato sugerido', example: 'date', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  dataType?: string;

  @ApiProperty({ description: 'ID de la autoridad asociada', example: 1, required: false })
  @IsOptional()
  @Transform(({ value }) => value !== undefined ? parseInt(value, 10) : undefined)
  @IsInt()
  @Min(1)
  authorityId?: number;

  @ApiProperty({ description: 'ID de la materia asociada', example: 1, required: false })
  @IsOptional()
  @Transform(({ value }) => value !== undefined ? parseInt(value, 10) : undefined)
  @IsInt()
  @Min(1)
  subjectId?: number;
}

