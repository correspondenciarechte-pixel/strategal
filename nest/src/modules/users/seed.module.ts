import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { RoleModule } from '../role/role.module';
import { User } from '../users/users.entity';
import { RoleMapping } from '../roles-mapping/role-mapping.entity';
import { ImpiTrackingTable } from '../impi-tracking-tables/entities/impi-tracking-table.entity';
import { ImpiTrackingHeader } from '../impi-tracking-tables/entities/impi-tracking-header.entity';

@Module({
    imports: [RoleModule, TypeOrmModule.forFeature([User, RoleMapping, ImpiTrackingTable, ImpiTrackingHeader]), ],
    providers: [SeedService],
    exports: [SeedService] 
})
export class SeedModule {}