import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';

export class CreateExpedienteDto {
  @ApiProperty({
    description: 'Título del expediente',
    example: 'Divorcio contencioso'
  })
  @IsString()
  @IsNotEmpty()
  titulo: string;

  @ApiProperty({
    description: 'Descripción detallada del expediente',
    example: 'Caso de divorcio por causales de adulterio'
  })
  @IsString()
  @IsNotEmpty()
  descripcion: string;

  @ApiProperty({
    description: 'Nombre del cliente',
    example: 'Juan Pérez'
  })
  @IsString()
  @IsNotEmpty()
  cliente: string;

  @ApiProperty({
    description: 'Materia legal del expediente',
    example: 'Derecho Familiar',
    required: false
  })
  @IsOptional()
  @IsString()
  materia?: string;

  @ApiProperty({
    description: 'Fecha de vencimiento del expediente',
    example: '2025-12-31',
    required: false
  })
  @IsOptional()
  @IsString()
  fechaVencimiento?: string;

  @ApiProperty({
    description: 'Prioridad del expediente',
    enum: ['baja', 'media', 'alta', 'urgente'],
    example: 'alta',
    required: false
  })
  @IsOptional()
  @IsEnum(['baja', 'media', 'alta', 'urgente'])
  prioridad?: 'baja' | 'media' | 'alta' | 'urgente';


  
}