import { Injectable, BadRequestException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { CreateUserDto, LoginUserDto } from './dto';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './users.entity';
import { Repository } from 'typeorm';
import { UserAccessTokensService } from '../user-access-tokens/user-access-tokens.service';
import * as bcrypt from 'bcryptjs';
import { customAlphabet } from 'nanoid';
import { PasswordResetPinService } from '../password-reset-pin/password-reset-pin.service';
import moment from 'moment-timezone';
import { RoleMappingService } from '../roles-mapping/role-mapping.service';

@Injectable()
export class UsersService {
    constructor(
       @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly userAccessTokensService: UserAccessTokensService,
        private readonly passwordResetPinService: PasswordResetPinService,
        private readonly roleMappingService: RoleMappingService,
      ) {
        moment.tz.setDefault('America/Mexico_City');
      }

    async findOne(userId: number): Promise<User | null> {
        return this.userRepository.findOne({ where: { id: userId } });
    }
      
    async Create(user: { username: string, password: string, email: string, active: boolean, roles: string }): Promise<User> {
        const existingUser = await this.userRepository.findOne({ where:{ email: user.email }});
        if (existingUser) {
            throw new BadRequestException('El correo ya ha sido utilizado');
        }

        const hashedPassword = await bcrypt.hash(user.password, 13);
        const newUser = this.userRepository.create({ ...user, password: hashedPassword });
        const savedUser = await this.userRepository.save(newUser);
        
        await this.roleMappingService.NewRoleMapping(savedUser, user.roles);
        return savedUser;
    }

    async CreateUser(userDto: CreateUserDto, role: string): Promise<object> {
        const findUser = await this.userRepository.findOne({ where: { email: userDto.email } });
        if (findUser) {
            throw new BadRequestException('El correo ya ha sido utilizado');
        }
        
        const hashedPassword = await bcrypt.hash(userDto.password, 13);
        const newUser = this.userRepository.create({
            ...userDto,
            password: hashedPassword,
            active: true
        });

        const savedUser = await this.userRepository.save(newUser);
        await this.roleMappingService.NewRoleMapping(savedUser, role);

        const loginCredentials = {
            email: userDto.email,
            password: userDto.password
        };

        return this.Login(loginCredentials);
    }

    async Login(credentials: { email: string; password: string }) {
      try {
          const { email, password } = credentials;

          console.log('--- Login Debug ---');
          console.log('Intentando iniciar sesión con email:', email);

          const user = await this.userRepository.findOne({
              where: { email },
              relations: ['roleMapping', 'roleMapping.role']
          });

          if (!user) {
              console.log('Resultado: Usuario NO encontrado en la base de datos.');
              console.log('-------------------');
              throw new BadRequestException('Invalid email or password');
          }
          
          console.log('Resultado: Usuario encontrado ->', user.username, 'con rol ->', user.roleMapping?.role?.name);
          
          const isPasswordValid = await bcrypt.compare(password, user.password);
          
          console.log('¿La contraseña proporcionada es válida?:', isPasswordValid);
          console.log('-------------------');

          if (!isPasswordValid) {
              throw new BadRequestException('Invalid email or password');
          }

          const role = user.roleMapping?.role;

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
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                      lastLoginAt: new Date().toISOString()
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
     
    async Logout(token: { token: string }): Promise<{ success: boolean }> {
        if (!token || !token.token) {
            throw new BadRequestException('Token no proporcionado.');
        }
        await this.userAccessTokensService.InvalidateToken(token.token);
        return { success: true };
    }
     
    async RecoveryPassword(emailDto: { email: string }): Promise<{ pin: string }> {
        const findUser = await this.userRepository.findOne({ where: { email: emailDto.email } });
        if (!findUser) {
            // No revelamos si el correo existe por seguridad
            throw new NotFoundException('Si el correo está registrado, se enviarán instrucciones.');
        }
        
        const generateCode = customAlphabet('0123456789', 4);
        const recoveryCode = generateCode();
        const expDate = moment().add(20, 'minutes').format();
        
        await this.passwordResetPinService.SavePin({
            pin: recoveryCode,
            email: findUser.email,
            expDate 
        });

        // En un caso real, este pin se enviaría por correo y no se devolvería en la respuesta
        return { pin: recoveryCode };
    }

    async ChangePassword(changePasswordDto: any): Promise<{ success: boolean }> {
        const findUser = await this.userRepository.findOne({ where: { email: changePasswordDto.email } });
        if (!findUser) {
            throw new NotFoundException('El correo no ha sido registrado');
        }
        
        const newPassword = await bcrypt.hash(changePasswordDto.password, 13);
        findUser.password = newPassword;
        await this.userRepository.save(findUser);
        
        return { success: true };
    }
}