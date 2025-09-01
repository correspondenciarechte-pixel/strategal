import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UsersCrudService } from './users-crud.service';
import { User } from './users.entity';
import { Role } from '../role/role.entity';
import { RolesMapping } from '../roles-mapping/roles-mapping.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { PasswordResetPinModule } from '../password-reset-pin/password-reset-pin.module';
import { RolesMappingModule } from '../roles-mapping/roles-mapping.module';
import { RolesModule } from '../role/role.module';
import { SeedService } from './seed.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Role, RolesMapping]),
    UserAccessTokensModule,
    PasswordResetPinModule,
    RolesMappingModule,
    RolesModule,
  ],
  providers: [UsersService, UsersCrudService, SeedService],
  controllers: [UsersController],
  exports: [UsersService] // ✅ Exportar UsersService para que otros módulos lo usen
})
export class UsersModule {}

export { User };
