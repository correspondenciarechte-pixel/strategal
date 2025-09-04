import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { RolesModule } from '../role/role.module';
import { User } from '../users/users.entity';
import { RolesMapping } from '../roles-mapping/roles-mapping.entity';

@Module({
    imports: [RolesModule, TypeOrmModule.forFeature([User, RolesMapping]), ],
    providers: [SeedService],
    exports: [SeedService] 
})
export class SeedModule {}