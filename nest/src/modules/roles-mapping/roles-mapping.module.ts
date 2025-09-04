import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesMapping } from './roles-mapping.entity';
import { RolesMappingService } from './roles-mapping.service';
import { RolesModule } from '../role/role.module';
@Module({
    imports: [
        TypeOrmModule.forFeature([RolesMapping]),
        RolesModule
    ],
    providers: [RolesMappingService],
    exports: [RolesMappingService]
})
export class RolesMappingModule {
}

