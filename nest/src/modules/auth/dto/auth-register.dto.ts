import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuthRegisterDto {
    @ApiProperty({
        description: 'Username (unique)',
        example: 'johndoe',
        minLength: 3,
        maxLength: 50
    })
    @IsString()
    @MinLength(3, { message: 'Username must be at least 3 characters long' })
    @MaxLength(50, { message: 'Username cannot exceed 50 characters' })
    username: string;

    @ApiProperty({
        description: 'Full name',
        example: 'John Doe',
        minLength: 2,
        maxLength: 100
    })
    @IsString()
    @MinLength(2, { message: 'Name must be at least 2 characters long' })
    @MaxLength(100, { message: 'Name cannot exceed 100 characters' })
    name: string;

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
    @MinLength(8, { message: 'Password must be at least 8 characters long' })
    password: string;

    @ApiPropertyOptional({
        description: 'User role',
        example: 'User',
        enum: ['SuperAdmin', 'Admin', 'Moderator', 'User'],
        default: 'User'
    })
    @IsOptional()
    @IsString()
    @IsIn(['SuperAdmin', 'Admin', 'Moderator', 'User'], { 
        message: 'Role must be one of: SuperAdmin, Admin, Moderator, User' 
    })
    role?: string = 'User';
}