import { Injectable, NotFoundException, Logger, BadRequestException } from '@nestjs/common';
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
import { Task } from '../task/task.entity';

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);
  
  constructor(
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    @InjectRepository(CaseFile)
    private readonly caseFileRepository: Repository<CaseFile>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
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

   async GetRecentNotificationsForUser(userId: number, limit = 5): Promise<Alert[]> {
    return this.alertRepository.find({
      where: { 
        userId,
        isHandled: false 
      },
      relations: ['caseFile', 'caseFile.authority'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async MarkAsHandled(id: number): Promise<void> {
    const result = await this.alertRepository.update(id, {
      isHandled: true,
    });

    if (result.affected === 0) {
      throw new NotFoundException(`Alerta con ID "${id}" no encontrada.`);
    }
  }

  async CreateNotification(dto: CreateNotificationDto): Promise<NotificationResponseDto> {
    const user: User | null = await this.usersService.findOne(dto.userId);
    if (!user) throw new NotFoundException(`User with ID ${dto.userId} not found`);

    let task: Task | null = null;
    let caseFile: CaseFile | null = null;
    if (dto.taskId && dto.caseFileId) {
      task = await this.taskRepository.findOne({ 
        where: { id: dto.taskId }
      });
      if (!task) throw new NotFoundException(`Task with ID ${dto.taskId} not found`);
      
      caseFile = await this.caseFileRepository.findOne({ 
        where: { id: dto.caseFileId }
      });
      if (!caseFile) throw new NotFoundException(`CaseFile with ID ${dto.caseFileId} not found`);
    
    }

    const priority = await this.GetLowPriority();

    const alert = this.alertRepository.create({
      userId: dto.userId,
      caseFileId: dto.caseFileId,
      taskId: dto.taskId,
      caseFile: caseFile || undefined,
      // priority: priority,
      reason: dto.reason || (dto.caseFileId
        ? NotificationMessages.CASE_FILE_ASSIGNED(task?.title || dto.caseFileId.toString())
        : `Se le ha asignado la tarea ${task?.title || dto.taskId}`),
      generationDate: new Date(),
      channel: 'email and platform',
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
          ? `Estimado abogado ${nameOrUsername}, se le ha asignado el expediente ${task?.title}. Revise su panel para más detalles.`
          : `Estimado abogado ${nameOrUsername}, se le ha asignado la tarea ${task?.title}. Revise su panel para más detalles.`;

        await this.mailService.SendEmail([user.email], subject, message);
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
      // priority: priority,
      reason: `Se le ha asignado el expediente ${caseFile?.caseNumber || caseFileId}`,
      generationDate: new Date(),
      channel: 'email',
      isHandled: false,
    });

    const savedAlert = await this.alertRepository.save(alert);

    try {
      if (user.email) {
        const nameOrUsername = user.firstName || user.username || '';
        await this.mailService.SendEmail(
          [user.email],
          'Asignación de Expediente - Strategal',
          `Estimado abogado ${nameOrUsername}, se le ha asignado el expediente ${caseFile?.caseNumber || caseFileId}. Revise su panel para más detalles.`
        );
      }
    } catch (error) {
      this.logger.error(`Error sending case assignment email: ${error.message}`, error.stack);
    }

    return savedAlert;
  }


  async GetUnreadCount(userId: number): Promise<number> {
    return await this.alertRepository.count({
      where: { 
        userId,
        isHandled: false 
      }
    });
  }


  async CreateOverdueCasesNotification(userId: number, overdueCases: Array<{ id: number; caseNumber: string | null }>): Promise<Alert> {
    const user: User | null = await this.usersService.findOne(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    if (overdueCases.length === 0) {
      throw new BadRequestException('No hay casos rezagados para notificar');
    }

    const caseNumbers = overdueCases
      .map(cf => cf.caseNumber || `ID: ${cf.id}`)
      .join(', ');
    
    const caseCount = overdueCases.length;
    const reason = caseCount === 1
      ? `Tiene 1 expediente rezagado: ${caseNumbers}`
      : `Tiene ${caseCount} expedientes rezagados: ${caseNumbers}`;

    const firstCaseFile = overdueCases[0];
    const caseFile = await this.caseFileRepository.findOne({
      where: { id: firstCaseFile.id }
    });

    const alert = this.alertRepository.create({
      userId: userId,
      caseFileId: firstCaseFile.id,
      caseFile: caseFile || undefined,
      reason: reason,
      generationDate: new Date(),
      channel: 'email and platform',
      isHandled: false,
    });

    const savedAlert = await this.alertRepository.save(alert);

    try {
      if (user.email) {
        const nameOrUsername = user.firstName || user.username || '';
        const subject = 'Expedientes Rezagados - Strategal';
        
        const caseList = overdueCases
          .map((cf, index) => `  ${index + 1}. ${cf.caseNumber || `Expediente ID: ${cf.id}`}`)
          .join('\n');

        const message = `Estimado abogado ${nameOrUsername},\n\n` +
          `Se le informa que ${caseCount === 1 ? 'tiene 1 expediente rezagado' : `tiene ${caseCount} expedientes rezagados`}:\n\n` +
          `${caseList}\n\n` +
          `Por favor, revise estos expedientes en su panel para más detalles y tome las acciones necesarias.\n\n` +
          `Saludos,\nEquipo Strategal`;

        const htmlMessage = `
          <p>Estimado abogado ${nameOrUsername},</p>
          <p>Se le informa que ${caseCount === 1 ? 'tiene <strong>1 expediente rezagado</strong>' : `tiene <strong>${caseCount} expedientes rezagados</strong>`}:</p>
          <ul>
            ${overdueCases.map(cf => `<li>${cf.caseNumber || `Expediente ID: ${cf.id}`}</li>`).join('')}
          </ul>
          <p>Por favor, revise estos expedientes en su panel para más detalles y tome las acciones necesarias.</p>
          <p>Saludos,<br>Equipo Strategal</p>
        `;

        await this.mailService.SendEmail([user.email], subject, message, htmlMessage);
      }
    } catch (error) {
      this.logger.error(`Error sending overdue cases email notification: ${error.message}`, error.stack);
    }

    return savedAlert;
  }
}