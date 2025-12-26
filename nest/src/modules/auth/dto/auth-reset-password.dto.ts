import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AuthResetPasswordDto {
    @ApiProperty({
        description: 'Email address',
        example: 'user@authtemplate.com'
    })
    @IsEmail({}, { message: 'Por favor, ingrese un email válido' })
    email: string;

    @ApiProperty({
        description: 'Password reset PIN',
        example: '123456'
    })
    @IsString()
    pin: string;

    @ApiProperty({
        description: 'New password',
        example: 'NewSecurePassword123!',
        minLength: 8
    })
    @IsString()
    @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
    newPassword: string;
}