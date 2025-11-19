import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubWorkflowTable } from './entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from './entities/sub-workflow-header.entity';
import { SubWorkflowTablesService } from './sub-workflow-table.service';
import { SubWorkflowTablesController } from './sub-workflow-table.controller';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([SubWorkflowTable, SubWorkflowHeader]),
    UserAccessTokensModule,
  ],
  controllers: [SubWorkflowTablesController],
  providers: [SubWorkflowTablesService],
  exports: [SubWorkflowTablesService],
})
export class SubWorkflowTablesModule {}

