import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { RoleModule } from '../role/role.module';
import { User } from '../users/users.entity';
import { RoleMapping } from '../roles-mapping/role-mapping.entity';
import { SubWorkflowTable } from '../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';

@Module({
    imports: [RoleModule, TypeOrmModule.forFeature([User, RoleMapping, SubWorkflowTable, SubWorkflowHeader]), ],
    providers: [SeedService],
    exports: [SeedService] 
})
export class SeedModule {}