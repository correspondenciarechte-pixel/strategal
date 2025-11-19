import { forwardRef, Module } from '@nestjs/common';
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
import { SubjectModule } from '../subject/subject.module';
import { AuthoritiesModule } from '../authority/authority.module';
import { PriorityModule } from '../priority/priority.module';
import { DocumentTypeModule } from '../document-type/document-type.module';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { ImpiTrackingTable } from '../impi-tracking-tables/entities/impi-tracking-table.entity';
import { ImpiTrackingHeader } from '../impi-tracking-tables/entities/impi-tracking-header.entity';
import { RoomModule } from '../rooms/room.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Role,
      RoleMapping,
      TrackingHeader,
      CaseFile,
      ImpiTrackingTable,
      ImpiTrackingHeader,
    ]),
    UserAccessTokensModule,
    PasswordResetPinModule,
    RoleMappingModule,
    RoleModule,
    StatusTaskModule,
    SubjectModule,
    AuthoritiesModule,
    PriorityModule,
    DocumentTypeModule,
    RoomModule,
    

  ],
  providers: [UsersService, UsersCrudService, SeedService,],
  controllers: [UsersController],
  exports: [TypeOrmModule, UsersService] 
})
export class UsersModule {}

export { User };
