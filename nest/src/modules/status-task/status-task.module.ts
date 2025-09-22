import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StatusTaskService } from './status-task.service';
import { StatusTaskController } from './status-task.controller';
import { StatusTask } from './status-task.entity';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([StatusTask]),
    UserAccessTokensModule
  ],
  controllers: [StatusTaskController],
  providers: [StatusTaskService],
  exports: [StatusTaskService, TypeOrmModule]
})
export class StatusTaskModule {}
