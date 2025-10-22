import { IsOptional, IsString, IsBoolean, IsEmail } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserDto {
    @ApiPropertyOptional({ 
        description: 'Username',
        example: 'johndoe'
    })
    @IsOptional()
    @IsString()
    username?: string;

    @ApiPropertyOptional({ 
        description: 'First name',
        example: 'John'
    })
    @IsOptional()
    @IsString()
    firstName?: string;

    @ApiPropertyOptional({ 
        description: 'Last name',
        example: 'Doe'
    })
    @IsOptional()
    @IsString()
    lastName?: string;

    @ApiPropertyOptional({ 
        description: 'Email address',
        example: 'john.doe@example.com'
    })
    @IsOptional()
    @IsEmail()
    email?: string;

    @ApiPropertyOptional({ 
        description: 'Email verified status',
        example: true
    })
    @IsOptional()
    @IsBoolean()
    emailVerified?: boolean;

    @ApiPropertyOptional({ 
        description: 'Active status - Controls if user can access the system',
        example: true
    })
    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @ApiPropertyOptional({ 
        description: 'Color hex code for user avatar',
        example: '#3B82F6'
    })
    @IsOptional()
    @IsString()
    colorHex?: string;
}
