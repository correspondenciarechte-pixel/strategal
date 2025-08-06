import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AuthForgotPasswordDto {
    @ApiProperty({
        description: 'Email address to send password reset instructions',
        example: 'user@authtemplate.com'
    })
    @IsEmail({}, { message: 'Please provide a valid email address' })
    email: string;
}