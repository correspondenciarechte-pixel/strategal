import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationRule } from './notification-rule.entity';
import { CreateNotificationRuleDto } from './dto/create-notification-rule.dto';
import { UpdateNotificationRuleDto } from './dto/update-notification-rule.dto';
import { MailService } from '../mail/mail.service';
import { Cron, CronExpression } from '@nestjs/schedule'; 
import { OnEvent } from '@nestjs/event-emitter'; 
import { ConfigService } from '@nestjs/config';
import { TrackingCaseFile } from '../TrackingCaseFile/entities/tracking-case-file.entity';
import { SubWorkflowTrackingCaseFile } from '../sub-workflow-tracking-case-file/entities/sub-workflow-tracking-case-file.entity';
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
    @InjectRepository(TrackingCaseFile)
    private readonly trackingRepo: Repository<TrackingCaseFile>,
    @InjectRepository(SubWorkflowTrackingCaseFile)
    private readonly subWorkflowRepo: Repository<SubWorkflowTrackingCaseFile>,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async CreateRule(createDto: CreateNotificationRuleDto) {
    if (createDto.TriggerType === 1 && !createDto.EventKey && !createDto.HeaderId) {
      throw new Error('Debes especificar un Evento o una Columna (HeaderId) para este tipo de disparador.');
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

  @OnEvent('workflow.value_updated')
  async HandleValueUpdate(payload: any) {
    if (!payload.newValue) return; 
    const tableIdToSearch = payload.tableId === 'tracking' ? null : payload.tableId;

    const rulesToRun = await this.ruleRepository.find({
      where: {
        TriggerType: 1,           
        IsActive: true,           
        SubjectId: payload.subjectId, 
        AuthId: payload.authId,
        TableId: tableIdToSearch, 
        HeaderId: payload.headerId
      }
    });

    if (rulesToRun.length === 0) return;

    for (const rule of rulesToRun) {
       await this.ExecuteNotification(rule, payload);
    }
  }

  // Se ejecuta todos los días a las 3:00 AM
  @Cron('0 3 * * *') 
  async CheckPeriodicRules() {

    const periodicRules = await this.ruleRepository.find({
      where: { TriggerType: 2, IsActive: true }
    });

    if (!periodicRules.length) return;

    for (const rule of periodicRules) {
      await this.ProcessSinglePeriodicRule(rule);
    }
  }

  private async ProcessSinglePeriodicRule(rule: NotificationRule) {
    const today = new Date();
    // Normalizar 'Hoy' para evitar problemas de horas
    today.setHours(0, 0, 0, 0);

    const targetDate = new Date(today);

    if (rule.DaysBeforeLag) {
        targetDate.setDate(today.getDate() - rule.DaysBeforeLag);
    } 
    else if (rule.DaysAfterLag) {
        targetDate.setDate(today.getDate() + rule.DaysAfterLag);
    } 
    else {
        return; 
    }

    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0'); // Meses en JS son 0-11
    const day = String(targetDate.getDate()).padStart(2, '0');
    
    const targetDateString = `${year}-${month}-${day}`;

    let recordsFound: any[] = [];

    if (rule.IsTrackingTable || rule.TableId === null) {
        recordsFound = await this.trackingRepo
            .createQueryBuilder('t')
            .leftJoinAndSelect('t.caseFile', 'cf')
            .leftJoinAndSelect('cf.subject', 'subject')
            .leftJoinAndSelect('cf.authority', 'auth')
            .where('t.trackingHeaderId = :headerId', { headerId: rule.HeaderId })
            .andWhere('DATE(t.trackingDate) = :target', { target: targetDateString })
            .andWhere('cf.subjectId = :subjectId', { subjectId: rule.SubjectId })
            .andWhere('cf.authorityId = :authId', { authId: rule.AuthId })
            .getMany();
    } else {
        recordsFound = await this.subWorkflowRepo
            .createQueryBuilder('st')
            .leftJoinAndSelect('st.caseFile', 'cf')
            .leftJoinAndSelect('cf.subject', 'subject')
            .leftJoinAndSelect('cf.authority', 'auth')
            .where('st.trackingHeaderId = :headerId', { headerId: rule.HeaderId })
            .andWhere('st.trackingTableId = :tableId', { tableId: rule.TableId })
            .andWhere('DATE(st.trackingDate) = :target', { target: targetDateString })
            .andWhere('cf.subjectId = :subjectId', { subjectId: rule.SubjectId })
            .andWhere('cf.authorityId = :authId', { authId: rule.AuthId })
            .getMany();
    }

    if (recordsFound.length > 0) {
        
        for (const record of recordsFound) {
            const realDbDate = record.trackingDate instanceof Date 
                ? record.trackingDate.toISOString().split('T')[0] 
                : record.trackingDate;

            const payload = {
                newValue: realDbDate, 
                numeroExpediente: record.caseFile?.caseNumber || 'S/N',
                nombreCliente: 'Cliente', 
            };
            
            await this.ExecuteNotification(rule, payload);
        }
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
        }
      }

    } catch (error) {
    } finally {
      this.IsProcessing = false;
    }
  }

  private async ExecuteNotification(rule: NotificationRule, payload: any) {
    const { Channel, Template } = rule; 

    const devRedirect = this.configService.get<string>('DEV_EMAIL_REDIRECT');
    const recipients = devRedirect ? [devRedirect] : ['fallback@jarabesoft.com'];

    let messageBody = Template || '';
    messageBody = messageBody.replace('{nuevoValor}', String(payload.newValue || ''));
    messageBody = messageBody.replace('{numeroExpediente}', String(payload.numeroExpediente || ''));
    messageBody = messageBody.replace('{nombreCliente}', String(payload.nombreCliente || ''));

    try {
      if (Channel.includes('mail')) { 
        await this.mailService.SendEmail(
          recipients, 
          'Aviso Automático de Expediente',
          messageBody,
        );
      }
    } catch (error) {
    }
  }
}