import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { User } from '../users/users.entity';
import { RolesMappingModule } from '../roles-mapping/roles-mapping.module';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { PasswordResetPinModule } from '../password-reset-pin/password-reset-pin.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    RolesMappingModule,
    UserAccessTokensModule,
    PasswordResetPinModule,
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}