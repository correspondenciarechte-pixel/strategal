import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertsService } from './alert.service';
import { AlertsController } from './alert.controller';
import { Alert } from './alert.entity';
import { User } from '../users/users.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { MailModule } from '../mail/mail.module';
import { UsersModule } from '../users/users.module';
import { CaseFilesModule } from '../case-file/case-file.module';
import { TasksModule } from '../task/task.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Alert, CaseFile, User]),
    MailModule,
    forwardRef(() => UsersModule),
    forwardRef(() => CaseFilesModule),
    TasksModule,
  ],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [AlertsService],
})
export class AlertModule {}