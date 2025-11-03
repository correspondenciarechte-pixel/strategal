import { Injectable, BadRequestException, UnauthorizedException, ConflictException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/users.entity';
import { RoleMappingService } from '../roles-mapping/role-mapping.service';
import { UserAccessTokensService } from '../user-access-tokens/user-access-tokens.service';
import { PasswordResetPinService } from '../password-reset-pin/password-reset-pin.service';
import * as bcrypt from 'bcryptjs';
import { customAlphabet } from 'nanoid';
import moment from 'moment-timezone';

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly roleMappingService: RoleMappingService,
        private readonly userAccessTokensService: UserAccessTokensService,
        private readonly passwordResetPinService: PasswordResetPinService,
    ) {
        moment.tz.setDefault('America/Mexico_City');
    }

  async Login(credentials: { email: string; password: string }) {
      try {
          const { email, password } = credentials;
          
          const user = await this.userRepository.findOne({
              where: { email },
              relations: ['roleMapping', 'roleMapping.role']
          });

          if (!user) {
              throw new BadRequestException('Invalid email or password');
          }

          if (user.isDeleted || !user.active) {
              throw new UnauthorizedException('Este usuario ha sido desactivado o eliminado');
          }

          const isPasswordValid = await bcrypt.compare(password, user.password);
          if (!isPasswordValid) {
              throw new BadRequestException('Invalid email or password');
          }

          const role = user.roleMapping?.role;

          user.lastLoginAt = new Date();
          await this.userRepository.save(user);

          const token = await this.userAccessTokensService.GenerateToken({ 
              id: user.id, 
              username: user.username,
              role: role
          });

          return {
              success: true,
              message: 'Login successful',
              data: {
                  user: {
                      id: user.id.toString(),
                      firstName: user.firstName,
                      lastName: user.lastName,
                      email: user.email,
                      role: user.roleMapping?.role?.name || 'Usuario invitado',
                      permissions: [],
                      isEmailVerified: user.emailVerified,
                      isActive: user.active,
                      createdAt: user.createdAt?.toISOString() || new Date().toISOString(),
                      updatedAt: user.updatedAt?.toISOString() || new Date().toISOString(),
                      lastLoginAt: user.lastLoginAt?.toISOString() || new Date().toISOString()
                  },
                  token: token,
                  refreshToken: 'refresh-' + token, 
                  expiresIn: 18000 
              },
              timestamp: new Date().toISOString()
          };
      } catch (error) {
          throw new BadRequestException(error.message || 'Login failed');
      }
  }

    async Register(userData: { username: string; firstName: string; lastName: string; email: string; password: string }, roleName: string = 'Usuario invitado') {
        const { username, firstName, lastName, email, password } = userData;

        const existingEmail = await this.userRepository.findOne({ where: { email } });
        if (existingEmail) {
            throw new ConflictException('El correo electrónico ya está registrado');
        }

        const existingUsername = await this.userRepository.findOne({ where: { username } });
        if (existingUsername) {
            throw new ConflictException('El nombre de usuario ya está en uso');
        }

        try {
            const hashedPassword = await bcrypt.hash(password, 13);

            const user = this.userRepository.create({
                username,
                firstName,
                lastName,
                email,
                password: hashedPassword,
                emailVerified: false,
                active: true
            });

            const savedUser = await this.userRepository.save(user);

            const roleMapping = await this.roleMappingService.NewRoleMapping(savedUser, roleName);

            const token = await this.userAccessTokensService.GenerateToken({
                id: savedUser.id,
                username: savedUser.username,
                role: roleMapping.role
            });

            return {
                success: true,
                message: 'Registration successful',
                data: {
                    user: {
                        id: savedUser.id.toString(),
                        firstName: savedUser.firstName,
                        lastName: savedUser.lastName,
                        email: savedUser.email,
                        role: roleName,
                        permissions: [],
                        isEmailVerified: savedUser.emailVerified,
                        isActive: savedUser.active,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    },
                    token: token,
                    refreshToken: 'refresh-' + token,
                    expiresIn: 3600
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            if (error instanceof ConflictException || error instanceof BadRequestException) {
                throw error;
            }
            throw new InternalServerErrorException('Error interno del servidor al registrar usuario');
        }
    }

    async Logout(token: { token: string }) {
        try {
            const tokenString = token.token;
            
            await this.InvalidateSpecificToken(tokenString);
            
            const invalidatedCount = await this.InvalidateAllUserTokens(tokenString);
            
            return {
                success: true,
                message: 'Logout successful',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new BadRequestException(error.message || 'Logout failed');
        }
    }

    private async InvalidateSpecificToken(token: string): Promise<void> {
        await this.userAccessTokensService.InvalidateToken(token);
    }

    private async InvalidateAllUserTokens(token: string): Promise<number> {
        const tokenData = await this.userAccessTokensService.FindTokenInDatabase(token);
        if (!tokenData) {
            return 0;
        }
        
        return await this.userAccessTokensService.InvalidateAllUserTokens(tokenData.userId);
    }

    async ForgotPassword(emailData: { email: string }) {
        try {
            const { email } = emailData;
            const user = await this.userRepository.findOne({ where: { email } });
            
            if (!user) {
                return {
                    success: true,
                    message: 'If this email is registered, you will receive reset instructions.',
                    timestamp: new Date().toISOString()
                };
            }

            const generateCode = customAlphabet('0123456789', 4);
            const recoveryCode = generateCode().padStart(4, '0');
            const expDate = moment().add(20, 'minutes').format();

            const passwordResetPin = {
                pin: recoveryCode,
                email: user.email,
                expDate
            };

            await this.passwordResetPinService.SavePin(passwordResetPin);

            return {
                success: true,
                message: 'If this email is registered, you will receive reset instructions.',
                data: {
                    pin: recoveryCode
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new BadRequestException(error.message || 'Password recovery failed');
        }
    }

    async ResetPassword(data: { email: string; pin: string; newPassword: string }) {
        try {
            const { email, pin, newPassword } = data;
            
            const isValidPin = await this.passwordResetPinService.ValidatePin(email, pin);
            if (!isValidPin) {
                throw new BadRequestException('Invalid or expired recovery PIN');
            }

            const user = await this.userRepository.findOne({ where: { email } });
            if (!user) {
                throw new BadRequestException('User not found');
            }

            const hashedPassword = await bcrypt.hash(newPassword, 13);
            user.password = hashedPassword;
            await this.userRepository.save(user);

            await this.passwordResetPinService.InvalidatePin(email, pin);

            return {
                success: true,
                message: 'Password reset successful',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new BadRequestException(error.message || 'Password reset failed');
        }
    }

    async RefreshToken(refreshTokenData: { refreshToken: string }) {
        try {
            const { refreshToken } = refreshTokenData;
            
            if (!refreshToken || !refreshToken.startsWith('refresh-')) {
                throw new BadRequestException('Invalid refresh token');
            }

            const originalToken = refreshToken.replace('refresh-', '');
            
            const isValidToken = await this.userAccessTokensService.VerifyToken(originalToken);
            if (!isValidToken) {
                throw new BadRequestException('Invalid refresh token');
            }

            return {
                success: true,
                message: 'Token refreshed successfully',
                data: {
                    token: originalToken,
                    refreshToken: refreshToken,
                    expiresIn: 18000
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new BadRequestException(error.message || 'Token refresh failed');
        }
    }


}