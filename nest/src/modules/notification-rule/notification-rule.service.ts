import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationRule } from './notification-rule.entity';
import { CreateNotificationRuleDto } from './dto/create-notification-rule.dto';
import { UpdateNotificationRuleDto } from './dto/update-notification-rule.dto';
import { MailService } from '../mail/mail.service';
import { Cron, CronExpression } from '@nestjs/schedule'; 
import { OnEvent } from '@nestjs/event-emitter'; 

@Injectable()
export class NotificationRulesService {
    private readonly logger = new Logger(NotificationRulesService.name);

  constructor(
    @InjectRepository(NotificationRule)
    private readonly ruleRepository: Repository<NotificationRule>,
    private readonly mailService: MailService,
  ) {
    this.logger.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
    this.logger.error('  PRUEBA DE CONSTRUCTOR: ');
    this.logger.error('  NotificationRulesService SÍ SE ESTÁ CARGANDO');
    this.logger.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
  }

  async CreateRule(createDto: CreateNotificationRuleDto) {
    if (createDto.triggerType === 1 && !createDto.eventKey) {
      throw new Error('eventKey es requerido para triggerType 1');
    }
    if (createDto.triggerType === 2 && !createDto.frequency) {
      throw new Error('frequency es requerido para triggerType 2');
    }

    const newRule = this.ruleRepository.create(createDto);
    return this.ruleRepository.save(newRule);
  }

  async FindAll() {
    return this.ruleRepository.find();
  }

  async FindOne(id: string) {
    return this.ruleRepository.findOneBy({ id });
  }

  async UpdateRule(id: string, updateDto: UpdateNotificationRuleDto) {
    await this.ruleRepository.update(id, updateDto);
    return this.FindOne(id);
  }

  async DeleteRule(id: string) {
    return this.ruleRepository.delete(id);
  }

  @OnEvent('**') 
  async HandleEventTrigger(eventKey: string, payload: any) {
    this.logger.warn(
      `[DEBUG-LISTENER] ¡Evento recibido! Buscando reglas para eventKey: '${eventKey}'`,
    );
    const rulesToRun = await this.ruleRepository.find({
      where: {
        triggerType: 1,
        eventKey: eventKey,
        isActive: true,
      },
    });
    this.logger.warn(`[DEBUG-LISTENER] Reglas encontradas: ${rulesToRun.length}`);

    for (const rule of rulesToRun) {
        this.logger.log(
        `[DEBUG-LISTENER] Ejecutando regla ID: ${rule.id} para canal ${rule.channel}`,
      );
      await this.ExecuteNotification(rule, payload);
    }
  }

  @Cron(CronExpression.EVERY_MINUTE) 
  async HandlePeriodicRules() {
    const rulesToRun = await this.ruleRepository.find({
      where: {
        triggerType: 2,
        isActive: true,
      },
    });

    for (const rule of rulesToRun) {
      if (true) {
        await this.ExecuteNotification(rule, {});
        await this.ruleRepository.update(rule.id, { lastTriggerAt: new Date() });
      }
    }
  }


  private async ExecuteNotification(rule: NotificationRule, payload: any) {
    const { channel, template } = rule;

    const recipients = []; 
    const testRecipients = ['test@example.com'];
    const messageBody = rule.template; 
    const subject = 'Notificación Automática'; 

    try {
      if (channel === 'mail' || channel === 'both') {
        await this.mailService.SendEmail(
          testRecipients, 
          subject,
          messageBody,
        );
      }
      if (channel === 'platform' || channel === 'both') {
      }
    } catch (error) {
      console.error(`Error al ejecutar regla ${rule.id}:`, error);
    }
  }
}