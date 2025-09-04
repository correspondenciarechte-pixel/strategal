import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesService } from './role.service';
import { RolesController } from './role.controller';
import { Role } from './role.entity';
import { User } from '../users/users.entity'; 
@Module({
    imports: [TypeOrmModule.forFeature([Role, User])],
    controllers: [RolesController],
    providers: [RolesService],
    exports: [RolesService, TypeOrmModule.forFeature([Role])] 
})
export class RolesModule {}