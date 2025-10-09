import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alert } from './alert.entity';
import { MailService } from '../mail/mail.service';
import { UsersService } from '../users/users.service';
import { PriorityService } from '../priority/priority.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { User } from '../users/users.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { Priority } from '../priority/priority.entity';
import { NotificationMessages } from './constants/notification-messages.constants';

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);
  
  constructor(
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    @InjectRepository(CaseFile)
    private readonly caseFileRepository: Repository<CaseFile>,
    private readonly usersService: UsersService,
    private readonly mailService: MailService,
    private readonly priorityService: PriorityService,
  ) {}

  private async GetLowPriority(): Promise<Priority> {
    const lowPriority = await this.priorityService.findByName('Baja');
    if (!lowPriority) {
      throw new NotFoundException('Prioridad "Baja" no encontrada. Ejecute el seed primero.');
    }
    return lowPriority;
  }

  async CreateNotification(dto: CreateNotificationDto): Promise<NotificationResponseDto> {
    const user: User | null = await this.usersService.findOne(dto.userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${dto.userId} not found`);
    }

    let caseFile: CaseFile | null = null;
    if (dto.caseFileId) {
      caseFile = await this.caseFileRepository.findOne({ 
        where: { id: dto.caseFileId }
      });
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${dto.caseFileId} not found`);
      }
    }

    const priority = await this.GetLowPriority();

    const alert = this.alertRepository.create({
      userId: dto.userId,
      caseFileId: dto.caseFileId,
      taskId: dto.taskId,
      caseFile: caseFile || undefined,
      priority: priority,
      reason: dto.reason || (dto.caseFileId
        ? NotificationMessages.CASE_FILE_ASSIGNED(caseFile?.caseNumber || dto.caseFileId.toString())
        : `Se le ha asignado la tarea ${dto.taskId}`),
      generationDate: new Date(),
      channel: 'email',
      isHandled: false,
    });

    const savedAlert = await this.alertRepository.save(alert);
    try {
      if (user.email) {
        const subject = dto.caseFileId
          ? 'Asignación de Expediente - Strategal'
          : 'Asignación de Tarea - Strategal';

        const nameOrUsername = user.firstName || user.username || '';
        const message = dto.caseFileId
          ? `Estimado abogado ${nameOrUsername}, se le ha asignado el expediente ${caseFile?.caseNumber || dto.caseFileId}. Revise su panel para más detalles.`
          : `Estimado abogado ${nameOrUsername}, se le ha asignado la tarea ${dto.taskId}. Revise su panel para más detalles.`;

        await this.mailService.sendEmail(user.email, subject, message);
      }
    } catch (error) {
      this.logger.error(`Error sending email notification: ${error.message}`, error.stack);
    }

    return {
      id: savedAlert.id,
      userId: savedAlert.userId,
      caseFileId: savedAlert.caseFileId,
      taskId: savedAlert.taskId,
      createdAt: savedAlert.createdAt,
    };
  }

  async SendCaseAssignmentNotification(userId: number, caseFileId: number): Promise<Alert> {
    const user: User | null = await this.usersService.findOne(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const caseFile: CaseFile | null = await this.caseFileRepository.findOne({ 
      where: { id: caseFileId }
    });
    if (!caseFile) {
      throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
    }

    const priority = await this.GetLowPriority();

    const alert = this.alertRepository.create({
      userId: userId,
      caseFileId: caseFileId,
      caseFile: caseFile || undefined,
      priority: priority,
      reason: `Se le ha asignado el expediente ${caseFile?.caseNumber || caseFileId}`,
      generationDate: new Date(),
      channel: 'email',
      isHandled: false,
    });

    const savedAlert = await this.alertRepository.save(alert);

    try {
      if (user.email) {
        const nameOrUsername = user.firstName || user.username || '';
        await this.mailService.sendEmail(
          user.email,
          'Asignación de Expediente - Strategal',
          `Estimado abogado ${nameOrUsername}, se le ha asignado el expediente ${caseFile?.caseNumber || caseFileId}. Revise su panel para más detalles.`
        );
      }
    } catch (error) {
      this.logger.error(`Error sending case assignment email: ${error.message}`, error.stack);
    }

    return savedAlert;
  }

  async GetRecentNotificationsForUser(userId: number, limit = 5): Promise<Alert[]> {
    return this.alertRepository.find({
      where: { userId },
      relations: ['caseFile', 'priority', 'caseFile.authority'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async MarkAsHandled(alertId: number, userId: number): Promise<Alert> {
    const alert = await this.alertRepository.findOne({ 
      where: { id: alertId } 
    });
    
    if (!alert) {
      throw new NotFoundException(`Alert with ID ${alertId} not found`);
    }

    if (alert.userId !== userId) {
      throw new NotFoundException(`Alert with ID ${alertId} not found for this user`);
    }

    const user = await this.usersService.findOne(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    alert.isHandled = true;
    alert.handledBy = user;
    alert.handledAt = new Date();

    return await this.alertRepository.save(alert);
  }

  async GetUnreadCount(userId: number): Promise<number> {
    return await this.alertRepository.count({
      where: { 
        userId,
        isHandled: false 
      }
    });
  }

  async GetUserNotifications(
    userId: number, 
    isHandled?: boolean, 
    page: number = 1, 
    limit: number = 10
  ): Promise<{ notifications: Alert[], total: number, page: number, limit: number }> {
    const skip = (page - 1) * limit;
    
    const whereCondition: any = { userId };
    if (isHandled !== undefined) {
      whereCondition.isHandled = isHandled;
    }

    const [notifications, total] = await this.alertRepository.findAndCount({
      where: whereCondition,
      relations: ['caseFile', 'priority', 'caseFile.authority'],
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      notifications,
      total,
      page,
      limit
    };
  }
}