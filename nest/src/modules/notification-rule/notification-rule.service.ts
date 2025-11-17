import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationRule } from './notification-rule.entity';
import { CreateNotificationRuleDto } from './dto/create-notification-rule.dto';
import { UpdateNotificationRuleDto } from './dto/update-notification-rule.dto';
import { MailService } from '../mail/mail.service';
import { Cron, CronExpression } from '@nestjs/schedule'; 
import { OnEvent } from '@nestjs/event-emitter'; 

interface TrackingUpdatedPayload {
  eventKey: string; 
  trackingRecord: any; 
  caseFile: any; 
  header: any;
}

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

    @OnEvent('tracking.updated')
     public async HandleTrackingEvent(payload: TrackingUpdatedPayload) {
    
    const eventKey = payload.eventKey;

    this.logger.warn(
      `[DEBUG-LISTENER] ¡Evento 'tracking.updated' RECIBIDO! Buscando reglas para eventKey (headerName): '${eventKey}'`,
    );

    if (!eventKey) {
      this.logger.error(
        `[DEBUG-LISTENER] El evento 'tracking.updated' se recibió, pero no contenía un 'eventKey' (headerName) en el payload.`,
      );
      return;
    }

    const rulesToRun = await this.ruleRepository.find({
      where: {
        triggerType: 1, 
        eventKey: eventKey, 
        isActive: true,
      },
    });
    this.logger.warn(`[DEBUG-LISTENER] Reglas encontradas para '${eventKey}': ${rulesToRun.length}`);

    for (const rule of rulesToRun) {
        this.logger.log(
        `[DEBUG-LISTENER] Ejecutando regla ID: ${rule.id} para canal ${rule.channel}`,
      );
      await this.ExecuteNotification(rule, payload);
    }
  }

    @Cron(CronExpression.EVERY_MINUTE) 
     async HandlePeriodicRules() {
    this.logger.log('[CRON] Buscando reglas periódicas (triggerType: 2)...');

    const rulesToRun = await this.ruleRepository.find({
      where: {
        triggerType: 2,
        isActive: true,
      },
    });

    if (rulesToRun.length > 0) {
      this.logger.log(`[CRON] Se encontraron ${rulesToRun.length} reglas periódicas para ejecutar.`);
    }

    for (const rule of rulesToRun) {
      try {
        this.logger.log(`[CRON] Ejecutando regla periódica ID: ${rule.id}`);
        await this.ExecuteNotification(rule, { source: 'Cron Job' }); 
        await this.ruleRepository.update(rule.id, { lastTriggerAt: new Date() });
      } catch (error) {
        this.logger.error(`[CRON] Error al ejecutar regla periódica ${rule.id}: ${error.message}`, error.stack);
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