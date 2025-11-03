import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsService } from './alert.service';
import { AlertsController } from './alert.controller';
import { Alert } from './alert.entity';
import { MailModule } from '../mail/mail.module';
import { UsersModule } from '../users/users.module';
import { PriorityModule } from '../priority/priority.module';
import { UserAccessTokensModule } from '../user-access-tokens/user-access-tokens.module';
import { CaseFile } from '../case-file/case-file.entity';
import { Task } from '../task/task.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Alert, CaseFile, Task]),
    MailModule,
    PriorityModule,
    UsersModule,
    UserAccessTokensModule,
  ],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [TypeOrmModule, AlertsService],
})
export class AlertModule {}