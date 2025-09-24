import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UsersCrudService } from './users-crud.service';
import { User } from './users.entity';
import { Role } from '../role/role.entity';
import { RoleMapping } from '../roles-mapping/role-mapping.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { PasswordResetPinModule } from '../password-reset-pin/password-reset-pin.module';
import { RoleMappingModule } from '../roles-mapping/role-mapping.module';
import { SeedService } from './seed.service';
import { RoleModule } from '../role/role.module';
import { StatusTaskModule } from '../status-task/status-task.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Role, RoleMapping]),
    UserAccessTokensModule,
    PasswordResetPinModule,
    RoleMappingModule,
    RoleModule,
    StatusTaskModule,
  ],
  providers: [UsersService, UsersCrudService, SeedService,],
  controllers: [UsersController],
  exports: [TypeOrmModule, UsersService] // ✅ Exportar UsersService para que otros módulos lo usen
})
export class UsersModule {}

export { User };
