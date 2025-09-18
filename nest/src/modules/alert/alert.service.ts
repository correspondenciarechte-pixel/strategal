import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alert } from './alert.entity';
import { MailService } from '../mail/mail.service';
import { UsersService } from '../users/users.service';
import { CaseFilesService } from '../case-file/case-file.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { User } from '../users/users.entity';
import { CaseFile } from '../case-file/case-file.entity';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    private readonly usersService: UsersService,
    private readonly caseFilesService: CaseFilesService,
    private readonly mailService: MailService,
  ) {}

  async create(data: Partial<Alert>): Promise<Alert> {
    const alert = this.alertRepository.create(data);
    return this.alertRepository.save(alert);
  }

  async findAll(): Promise<Alert[]> {
    return this.alertRepository.find({ relations: ['caseFile', 'handledBy'] });
  }

  async findOne(id: number): Promise<Alert> {
    const alert = await this.alertRepository.findOne({ where: { id }, relations: ['caseFile', 'handledBy'] });
    if (!alert) {
      throw new NotFoundException(`Alert with ID ${id} not found`);
    }
    return alert;
  }

  async update(id: number, data: Partial<Alert>): Promise<Alert> {
    const alert = await this.findOne(id);
    this.alertRepository.merge(alert, data);
    return this.alertRepository.save(alert);
  }

  async remove(id: number): Promise<void> {
    const result = await this.alertRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`Alert with ID ${id} not found`);
    }
  }

  async CreateNotification(dto: CreateNotificationDto): Promise<NotificationResponseDto> {
    const user: User | null = await this.usersService.findOne(dto.userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${dto.userId} not found`);
    }

    let caseFile: CaseFile | null = null;
    if (dto.caseFileId) {
      caseFile = await this.caseFilesService.findOne(dto.caseFileId);
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${dto.caseFileId} not found`);
      }
    }

    const alert = this.alertRepository.create({
      userId: dto.userId,
      caseFileId: dto.caseFileId,
      taskId: dto.taskId,
      caseFile: caseFile || undefined,
      reason: dto.caseFileId
        ? `Se le ha asignado el expediente ${caseFile?.caseNumber || dto.caseFileId}`
        : `Se le ha asignado la tarea ${dto.taskId}`,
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
      console.error('Error sending email notification:', error);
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

    const caseFile: CaseFile = await this.caseFilesService.findOne(caseFileId);
    if (!caseFile) {
      throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
    }

    const alert = this.alertRepository.create({
      userId,
      caseFileId,
      caseFile: caseFile || undefined,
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
      console.error('Error sending email notification:', error);
    }

    return savedAlert;
  }
}