import { IsString, IsEmail, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateClientDto {
  @ApiPropertyOptional({ 
    description: 'Nombre del cliente',
    example: 'Juan Pérez'
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ 
    description: 'Correo electrónico del cliente',
    example: 'juan@example.com'
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ 
    description: 'Número de teléfono del cliente',
    example: '+525512345678'
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({ 
    description: 'Dirección del cliente',
    example: 'Calle Principal 123, Ciudad, Estado'
  })
  @IsOptional()
  @IsString()
  address?: string;
}



