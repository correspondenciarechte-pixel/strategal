import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AuthLoginDto {
    @ApiProperty({
        description: 'User email address',
        example: 'user@authtemplate.com'
    })
    @IsEmail({}, { message: 'Por favor, ingrese un email válido' })
    email: string;

    @ApiProperty({
        description: 'User password',
        example: 'User123!',
        minLength: 8
    })
    @IsString()
    @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
    password: string;
}