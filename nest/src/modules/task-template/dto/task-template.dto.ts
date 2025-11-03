import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class TaskTemplateDto {
  @ApiProperty({ description: 'Nombre de la plantilla', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ description: 'Autoridad relacionada', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  authority: string;

  @ApiProperty({ description: 'Asunto de la plantilla', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  subject: string;

  @ApiProperty({ description: 'Descripción detallada de la plantilla' })
  @IsString()
  @IsOptional() 
  description?: string;

  @ApiProperty({ description: 'Datos de tarea en formato JSON', required: false, maxLength: 255 })
  @IsString()
  @MaxLength(255)
  @IsOptional()
  taskData?: string | null;
}
