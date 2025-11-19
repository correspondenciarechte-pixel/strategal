import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';


export class CreateSubWorkflowTrackingCaseFileDto {
  @ApiProperty({ description: 'Identificador de la tabla de sub-workflow asociada', example: 1 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  trackingTableId: number;

  @ApiProperty({ description: 'Nombre visible del segmento/caso', example: 'Monitoreo declaración de uso' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @ApiProperty({ description: 'Código único del segmento/caso', example: 'declaracion_uso' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  code: string;

  @ApiProperty({ description: 'Descripción opcional', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiProperty({ description: 'Orden para mostrar el segmento', example: 1, required: false, default: 0 })
  @IsOptional()
  @Transform(({ value }) => value !== undefined ? parseInt(value, 10) : 0)
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @ApiProperty({ description: 'Indica si está activo', example: true, required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

