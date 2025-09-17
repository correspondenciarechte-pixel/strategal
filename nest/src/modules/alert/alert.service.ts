import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Alert } from './alert.entity';
import { MailService } from '../mail/mail.service';
import { UsersService } from '../users/users.service';
import { CaseFilesService } from '../case-file/case-file.service';
import { TasksService } from '../task/task.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(Alert)
    private readonly alertRepository: Repository<Alert>,
    private readonly usersService: UsersService,
    private readonly caseFilesService: CaseFilesService,
    private readonly mailService: MailService,
    private readonly tasksService: TasksService,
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

  async createNotification(dto: CreateNotificationDto): Promise<NotificationResponseDto> {
    const userSvc: any = this.usersService as any;
    let user: any = null;
    if (typeof userSvc?.findOne === 'function') {
      user = await userSvc.findOne(dto.userId);
      if (!user) {
        throw new NotFoundException(`User with ID ${dto.userId} not found`);
      }
    }

    const caseFileSvc: any = this.caseFilesService as any;
    let caseFile: any = null;
    if (dto.caseFileId && typeof caseFileSvc?.findOne === 'function') {
      caseFile = await caseFileSvc.findOne(dto.caseFileId);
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
      if (user?.email) {
        const subject = dto.caseFileId ? 'Asignación de Expediente - Strategal' : 'Asignación de Tarea - Strategal';
        const message = dto.caseFileId
          ? `Estimado abogado ${user.firstName || user.username || ''}, se le ha asignado el expediente ${caseFile?.caseNumber || dto.caseFileId}. Revise su panel para más detalles.`
          : `Estimado abogado ${user.firstName || user.username || ''}, se le ha asignado la tarea ${dto.taskId}. Revise su panel para más detalles.`;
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
    const userSvc: any = this.usersService as any;
    const caseFileSvc: any = this.caseFilesService as any;

    let user: any = null;
    if (typeof userSvc?.findOne === 'function') {
      user = await userSvc.findOne(userId);
      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }
    }

    let caseFile: any = null;
    if (typeof caseFileSvc?.findOne === 'function') {
      caseFile = await caseFileSvc.findOne(caseFileId);
      if (!caseFile) {
        throw new NotFoundException(`CaseFile with ID ${caseFileId} not found`);
      }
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
      if (user?.email) {
        await this.mailService.sendEmail(
          user.email,
          'Asignación de Expediente - Strategal',
          `Estimado abogado ${user.firstName || user.username || ''}, se le ha asignado el expediente ${caseFile?.caseNumber || caseFileId}. Revise su panel para más detalles.`
        );
      }
    } catch (error) {
      console.error('Error sending email notification:', error);
    }

    return savedAlert;
  }

  async sendTaskAssignmentNotification(userId: number, taskId: number): Promise<Alert> {
    const userSvc: any = this.usersService as any;
    const taskSvc: any = this.tasksService as any;

    let user: any = null;
    if (typeof userSvc?.findOne === 'function') {
      user = await userSvc.findOne(userId);
      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }
    }

    let task: any = null;
    if (typeof taskSvc?.findOne === 'function') {
      task = await taskSvc.findOne(taskId);
      if (!task) {
        throw new NotFoundException(`Task with ID ${taskId} not found`);
      }
    }

    const alert = this.alertRepository.create({
      userId,
      taskId,
      reason: `Se le ha asignado la tarea "${task?.title || taskId}"`,
      generationDate: new Date(),
      channel: 'email',
      isHandled: false,
    });

    const savedAlert = await this.alertRepository.save(alert);

    try {
      if (user?.email) {
        await this.mailService.sendEmail(
          user.email,
          'Asignación de Tarea - Strategal',
          `Estimado abogado ${user.firstName || user.username || ''}, se le ha asignado la tarea "${task?.title || taskId}". Revise su panel para más detalles.`
        );
      }
    } catch (error) {
      console.error('Error sending email notification:', error);
    }

    return savedAlert;
  }
}