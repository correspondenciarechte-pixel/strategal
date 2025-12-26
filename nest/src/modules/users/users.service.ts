import { Injectable, BadRequestException } from '@nestjs/common';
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
  async findOne(userId: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { id: userId } });
  }
    constructor(
       @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private UserAccessToken: UserAccessTokensService,
        private passwordResetPinService : PasswordResetPinService,
        private roleMappingService: RoleMappingService,
      ) {
        moment.tz.setDefault('America/Mexico_City');
      }
      
      async Create(user: { username?: string, password: string, email: string, active: boolean, roles: string }): Promise<any> {
    try {
      const existingUser = await this.userRepository.findOne({where:{ email: user.email }});
      if (existingUser && !existingUser.isDeleted) return;

      const hashedPassword = await bcrypt.hash(user.password, 13);
      if (existingUser && existingUser.isDeleted) {
        existingUser.password = hashedPassword;
        existingUser.active = user.active;
        existingUser.isDeleted = false;
        existingUser.username = user.username || user.email;
        await this.userRepository.save(existingUser);
        await this.roleMappingService.NewRoleMapping(existingUser, user.roles);
        return true;
      }

      const newUser = this.userRepository.create({ 
        ...user, 
        username: user.username || user.email,
        password: hashedPassword 
      });
       const savedUser = await this.userRepository.save(newUser);
       await this.roleMappingService.NewRoleMapping(newUser, user.roles)
      return true
    } catch (error) {
      console.error('Error al crear el usuario:', error.message);
    }
  }

      async CreateUser(user: CreateUserDto, role:string): Promise<object> {
        try {
          const findUser = await this.userRepository.findOne({ where: { email: user.email } });
          if (!!findUser && !findUser.isDeleted) throw new Error('El correo ya ha sido utilizado')

          const hashedPassword = await bcrypt.hash(user.password, 13);
          const username = user.email;

          if (findUser && findUser.isDeleted) {
            findUser.username = username;
            findUser.password = hashedPassword;
            findUser.firstName = user.firstName;
            findUser.lastName = user.lastName;
            findUser.active = true;
            findUser.isDeleted = false;
            await this.userRepository.save(findUser);
            await this.roleMappingService.NewRoleMapping(findUser, role);
          } else {
            let { email } = user;
            const newUser = this.userRepository.create({
              username,
              email,
              password: hashedPassword,
              active: true,
              firstName: user.firstName,
              lastName: user.lastName,
              isDeleted: false
            });
            await this.userRepository.save(newUser);
            await this.roleMappingService.NewRoleMapping(newUser, role);
          }
          const loginUser = {
            email: user.email,
            password: user.password
          }
          const verifyUser = this.Login(loginUser)
            return verifyUser;
        } catch (error) {
          throw new BadRequestException(error.message);
        }
      }

      async Login(user: LoginUserDto): Promise<object> {
        try {
          const { email, password } = user
          const findUser = await this.userRepository.findOne( { where: { email: email } });
          if (!findUser) throw new Error('El usuario no existe');
          const validatePassword = await bcrypt.compare(password, findUser.password)
          if (!validatePassword) throw new Error('La contraseña es incorrecta');
          await this.UserAccessToken.GenerateToken({ id: findUser.id, username: findUser.username, role: findUser.roleMapping?.role })
          const userInfo = await this.userRepository.findOne( { where: { email: email }, relations: ['accessTokens'] });
          return userInfo
        } catch (error) {
          throw new BadRequestException(error.message);
        }
      }
     

    }    
