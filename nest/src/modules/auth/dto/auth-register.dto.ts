import { IsEmail, IsString, MinLength, MaxLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuthRegisterDto {
    @ApiProperty({
        description: 'Username (optional, not used)',
        example: 'johndoe',
        required: false
    })
    @IsOptional()
    @IsString()
    username?: string;

    @ApiProperty({
        description: 'First name',
        example: 'John',
        minLength: 2,
        maxLength: 50
    })
    @IsString()
    @MinLength(2, { message: 'First name must be at least 2 characters long' })
    @MaxLength(50, { message: 'First name cannot exceed 50 characters' })
    firstName: string;

    @ApiProperty({
        description: 'Last name',
        example: 'Doe',
        minLength: 2,
        maxLength: 50
    })
    @IsString()
    @MinLength(2, { message: 'Last name must be at least 2 characters long' })
    @MaxLength(50, { message: 'Last name cannot exceed 50 characters' })
    lastName: string;

    @ApiProperty({
        description: 'Email address (unique)',
        example: 'john.doe@authtemplate.com'
    })
    @IsEmail({}, { message: 'Please provide a valid email address' })
    email: string;

    @ApiProperty({
        description: 'Password',
        example: 'SecurePassword123!',
        minLength: 8
    })
    @IsString()
    @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
    password: string;

    @ApiPropertyOptional({
        description: 'User role - Can be any valid role from the Role table',
        example: 'Usuario invitado',
        examples: {
            'Legal System Roles': {
                value: 'Socio',
                description: 'Roles del sistema legal: Socio, Gerente, Abogado, Auxiliar jurídico, Administración y tesorería, Usuario invitado'
            },
            'Generic Roles': {
                value: 'User',
                description: 'Roles genéricos: SuperAdmin, Admin, Moderator, User'
            }
        },
        default: 'Usuario invitado'
    })
    @IsOptional()
    @IsString({ message: 'Role must be a valid string' })
    role?: string = 'Usuario invitado';
}
