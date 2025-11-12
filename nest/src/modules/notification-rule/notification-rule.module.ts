import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationRule } from './notification-rule.entity';
import { NotificationRulesController } from './notification-rule.controller';
import { NotificationRulesService } from './notification-rule.service';
import { MailModule } from '../mail/mail.module'; 
import { EventEmitterModule } from '@nestjs/event-emitter';

@Module({
  imports: [
    TypeOrmModule.forFeature([NotificationRule]),
    MailModule, 
    EventEmitterModule,
  ],
  controllers: [NotificationRulesController],
  providers: [NotificationRulesService],
})
export class NotificationRulesModule {}