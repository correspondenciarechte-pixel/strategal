import { Body, Controller, Post, HttpCode, HttpStatus, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { Public } from '../user-access-tokens/jwt-public';
import {
    AuthLoginDto,
    AuthRegisterDto,
    AuthForgotPasswordDto,
    AuthResetPasswordDto,
    AuthRefreshTokenDto
} from './dto';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Public()
    @Post('Login')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'User login' })
    @ApiBody({ type: AuthLoginDto })
    @ApiResponse({ status: 200, description: 'Login successful' })
    @ApiResponse({ status: 401, description: 'Invalid credentials' })
    @ApiResponse({ status: 400, description: 'Validation error' })
    async Login(@Body() credentials: AuthLoginDto) {
        try {
            return await this.authService.Login(credentials);
        } catch (error) {
            console.error('Error durante el login:', error);
            
            if (error instanceof BadRequestException) {
                throw new BadRequestException('Invalid email or password');
            }
            
            throw new InternalServerErrorException('Login failed. Please try again.');
        }
    }

    @Public()
    @Post('Register')
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'User registration' })
    @ApiBody({ type: AuthRegisterDto })
    @ApiResponse({ status: 201, description: 'Registration successful' })
    @ApiResponse({ status: 400, description: 'Registration failed - Email or username already exists' })
    @ApiResponse({ status: 422, description: 'Validation error' })
    async Register(@Body() userData: AuthRegisterDto) {
        try {
            const { role = 'User', ...userInfo } = userData;
            return await this.authService.Register(userInfo, role);
        } catch (error) {
            if (error.message.includes('correo ya ha sido utilizado') || error.message.includes('email')) {
                throw new BadRequestException('Email address is already registered');
            }
            if (error.message.includes('username')) {
                throw new BadRequestException('Username is already taken');
            }
            throw new InternalServerErrorException('Registration failed. Please try again.');
        }
    }

    @Post('Logout')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'User logout' })
    @ApiResponse({ status: 200, description: 'Logout successful' })
    async Logout(@Body() token: any) {
        return this.authService.Logout(token);
    }

    @Public()
    @Post('ForgotPassword')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Request password reset' })
    @ApiBody({ type: AuthForgotPasswordDto })
    @ApiResponse({ status: 200, description: 'Password reset email sent' })
    @ApiResponse({ status: 404, description: 'Email not found' })
    async ForgotPassword(@Body() data: AuthForgotPasswordDto) {
        try {
            return await this.authService.ForgotPassword(data);
        } catch (error) {
            if (error.message.includes('not found') || error.message.includes('no existe')) {
                throw new BadRequestException('If this email is registered, you will receive reset instructions.');
            }
            throw new InternalServerErrorException('Password reset request failed. Please try again.');
        }
    }

    @Public()
    @Post('ResetPassword')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Reset password with PIN' })
    @ApiBody({ type: AuthResetPasswordDto })
    @ApiResponse({ status: 200, description: 'Password reset successful' })
    @ApiResponse({ status: 400, description: 'Invalid PIN or expired' })
    async ResetPassword(@Body() data: AuthResetPasswordDto) {
        try {
            return await this.authService.ResetPassword(data);
        } catch (error) {
            if (error.message.includes('PIN') || error.message.includes('expired')) {
                throw new BadRequestException('Invalid or expired reset PIN');
            }
            throw new InternalServerErrorException('Password reset failed. Please try again.');
        }
    }

    @Public()
    @Post('RefreshToken')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Refresh access token' })
    @ApiBody({ type: AuthRefreshTokenDto })
    @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
    @ApiResponse({ status: 401, description: 'Invalid refresh token' })
    async RefreshToken(@Body() data: AuthRefreshTokenDto) {
        try {
            return await this.authService.RefreshToken({ refreshToken: data.refreshToken });
        } catch (error) {
            throw new BadRequestException('Invalid or expired refresh token');
        }
    }

    @Public()
    @Post('VerifyEmail')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Verify email address' })
    @ApiResponse({ status: 200, description: 'Email verified successfully' })
    async VerifyEmail(@Body() data: { email: string; verificationCode: string }) {
        // TODO: Implement email verification logic
        return { message: 'Email verification not yet implemented' };
    }

    @Public()
    @Post('ResendVerificationCode')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Resend email verification code' })
    @ApiResponse({ status: 200, description: 'Verification code sent' })
    async ResendVerificationCode(@Body() data: { email: string }) {
        // TODO: Implement resend verification logic
        return { message: 'Resend verification not yet implemented' };
    }
}