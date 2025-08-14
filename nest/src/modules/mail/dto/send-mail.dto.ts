import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray, ArrayNotEmpty, IsOptional } from 'class-validator';

export class SendMailDto {
  @ApiProperty({
    description: 'Correo(s) del destinatario',
    example: ['destino1@ejemplo.com', 'destino2@ejemplo.com'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  to: string[];

  @ApiProperty({
    description: 'Asunto del correo',
    example: 'Prueba',
  })
  @IsString()
  subject: string;

  @ApiProperty({
    description: 'Contenido del correo',
    example: 'Hola, este es un correo de prueba.',
  })
  @IsString()
  text: string;
}
