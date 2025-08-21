import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UsersCrudService } from './users-crud.service';
import { User } from './users.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { PasswordResetPinModule } from '../password-reset-pin/password-reset-pin.module';
import { RolesMappingModule } from '../roles-mapping/roles-mapping.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    UserAccessTokensModule,
    PasswordResetPinModule,
    RolesMappingModule,
  ],
  providers: [UsersService, UsersCrudService],
  controllers: [UsersController],
  exports: [UsersService] // ✅ Exportar UsersService para que otros módulos lo usen
})
export class UsersModule {}

export { User };
