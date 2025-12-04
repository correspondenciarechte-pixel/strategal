import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationRule } from './notification-rule.entity';
import { NotificationRulesController } from './notification-rule.controller';
import { NotificationRulesService } from './notification-rule.service';
import { MailModule } from '../mail/mail.module'; 
import { EventEmitterModule } from '@nestjs/event-emitter';
import { TrackingCaseFile } from '../TrackingCaseFile/entities/tracking-case-file.entity';
import { SubWorkflowTrackingCaseFile } from '../sub-workflow-tracking-case-file/entities/sub-workflow-tracking-case-file.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NotificationRule,
      TrackingCaseFile,           
      SubWorkflowTrackingCaseFile
    ]),
    MailModule, 
    EventEmitterModule,
  ],
  controllers: [NotificationRulesController],
  providers: [NotificationRulesService],
})
export class NotificationRulesModule {}