import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AuthResetPasswordDto {
    @ApiProperty({
        description: 'Email address',
        example: 'user@authtemplate.com'
    })
    @IsEmail({}, { message: 'Please provide a valid email address' })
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
    @MinLength(8, { message: 'Password must be at least 8 characters long' })
    newPassword: string;
}