import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationRule } from './notification-rule.entity';
import { CreateNotificationRuleDto } from './dto/create-notification-rule.dto';
import { UpdateNotificationRuleDto } from './dto/update-notification-rule.dto';
import { MailService } from '../mail/mail.service';
import { Cron, CronExpression } from '@nestjs/schedule'; 
import { OnEvent } from '@nestjs/event-emitter'; 
const cronParser = require('cron-parser');

interface TrackingUpdatedPayload {
  eventKey: string; 
  trackingRecord: any; 
  caseFile: any; 
  header: any;
}

@Injectable()
export class NotificationRulesService {
  private readonly logger = new Logger(NotificationRulesService.name);
  private IsProcessing = false;
  
  constructor(
    @InjectRepository(NotificationRule)
    private readonly ruleRepository: Repository<NotificationRule>,
    private readonly mailService: MailService,
  ) {}

  async CreateRule(createDto: CreateNotificationRuleDto) {
    if (createDto.TriggerType === 1 && !createDto.EventKey) {
      throw new Error('EventKey es requerido para TriggerType 1');
    }
    if (createDto.TriggerType === 2 && !createDto.Frequency) {
      throw new Error('Frequency es requerido para TriggerType 2');
    }

    const newRule = this.ruleRepository.create(createDto);
    return this.ruleRepository.save(newRule);
  }

  async UpdateRule(id: string, updateDto: UpdateNotificationRuleDto) {
    await this.ruleRepository.update(id, updateDto);
    return this.FindOne(id);
  }


  async FindAll() {
    return this.ruleRepository.find();
  }

  async FindOne(id: string) {
    return this.ruleRepository.findOneBy({ Id: Number(id) });
  }

  async DeleteRule(id: string) {
    return this.ruleRepository.delete(id);
  }

  @OnEvent('tracking.updated')
  public async HandleTrackingEvent(payload: TrackingUpdatedPayload) {
    const eventKey = payload.eventKey;
    
    if (!eventKey) return;

    const rulesToRun = await this.ruleRepository.find({
      where: {
        TriggerType: 1,  
        EventKey: eventKey,
        IsActive: true 
      },
    });
    
    for (const rule of rulesToRun) {
      await this.ExecuteNotification(rule, payload);
    }
  }

@Cron(CronExpression.EVERY_MINUTE)
  async HandlePeriodicRules() {
    if (this.IsProcessing) {
      return;
    }

    this.IsProcessing = true;

    try {
      const rulesToCheck = await this.ruleRepository.find({
        where: {
          TriggerType: 2,
          IsActive: true,
        },
      });

      const now = new Date();

      for (const rule of rulesToCheck) {
        try {
          if (!rule.Frequency) continue;
          const interval = cronParser.parseExpression(rule.Frequency);
          const prevDate = interval.prev().toDate(); 
          const lastRun = rule.LastTriggerAt || new Date(0); 
          const diffMs = now.getTime() - prevDate.getTime();
          const oneMinuteMs = 60000;

          if (prevDate > lastRun && diffMs < oneMinuteMs) {
            
            await this.ExecuteNotification(rule, { source: 'Cron Job' });
            await this.ruleRepository.update(rule.Id, { LastTriggerAt: new Date() });
          
          } else {
          }
        } catch (innerError) {
          this.logger.error(`Error al evaluar regla ${rule.Id}:`, innerError);
        }
      }

    } catch (error) {
      this.logger.error('Error crítico en el Cron Job', error);
    } finally {
      this.IsProcessing = false;
    }
  }

  private async ExecuteNotification(rule: NotificationRule, payload: any) {
    const { Channel, Template } = rule; 

    const recipients = ['test@example.com']; 
    const messageBody = Template; 

    try {
      if (Channel.includes('mail')) { 
        await this.mailService.SendEmail(
          recipients, 
          'Notificación Automática',
          messageBody,
        );
      }
      if (Channel.includes('platform')) {
      }
    } catch (error) {
      this.logger.error(`Error ejecutando regla ${rule.Id}:`, error);
    }
  }
}