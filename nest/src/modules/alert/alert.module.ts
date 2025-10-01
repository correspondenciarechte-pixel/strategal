import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsService } from './alert.service';
import { AlertsController } from './alert.controller';
import { Alert } from './alert.entity';
import { MailModule } from '../mail/mail.module';
import { UsersModule } from '../users/users.module';
import { PriorityModule } from '../priority/priority.module';
import { CaseFilesModule } from '../case-file/case-file.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Alert]),
    MailModule,
    PriorityModule,
    forwardRef(() => UsersModule),
    forwardRef(() => CaseFilesModule),
  ],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [TypeOrmModule, AlertsService],
})
export class AlertModule {}