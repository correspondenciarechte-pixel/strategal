import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { RoleModule } from '../role/role.module';
import { User } from '../users/users.entity';
import { RoleMapping } from '../roles-mapping/role-mapping.entity';

@Module({
    imports: [RoleModule, TypeOrmModule.forFeature([User, RoleMapping]), ],
    providers: [SeedService],
    exports: [SeedService] 
})
export class SeedModule {}