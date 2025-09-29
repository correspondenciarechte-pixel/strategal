import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsService } from './alert.service';
import { AlertsController } from './alert.controller';
import { Alert } from './alert.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { MailModule } from '../mail/mail.module';
import { UsersModule } from '../users/users.module';
import { PriorityModule } from '../priority/priority.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Alert, CaseFile]),
    MailModule,
    forwardRef(() => UsersModule),
    PriorityModule,
  ],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [AlertsService],
})
export class AlertModule {}