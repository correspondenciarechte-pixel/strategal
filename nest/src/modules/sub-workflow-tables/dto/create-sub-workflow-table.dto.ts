import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateSubWorkflowTableDto {
  @ApiProperty({ description: 'Nombre visible de la tabla', example: 'Monitoreo declaración de uso' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @ApiProperty({ description: 'Código único de la tabla', example: 'monitoreo_declaracion_uso' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  code: string;

  @ApiProperty({ description: 'Descripción opcional', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiProperty({ description: 'Orden de despliegue', example: 1, required: false, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number = 0;

  @ApiProperty({ description: 'Indica si la tabla está activa', example: true, required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @ApiProperty({ description: 'ID de la autoridad asociada', example: 1, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  authorityId?: number;

  @ApiProperty({ description: 'ID de la materia asociada', example: 1, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  subjectId?: number;
}

