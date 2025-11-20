import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Not, In } from 'typeorm';
import { Cron } from '@nestjs/schedule';
import { CaseFile } from '../case-file/case-file.entity';
import { SubWorkflowTrackingCaseFile } from '../sub-workflow-tracking-case-file/entities/sub-workflow-tracking-case-file.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';
import { TrackingCaseFile } from '../TrackingCaseFile/entities/tracking-case-file.entity';
import { Task } from '../task/task.entity';
import { NonWorkingDay } from '../non-working-day/non-working-day.entity';
import { BusinessDaysUtil } from '../../common/utils/business-days.util';
import { StatusTask } from '../status-task/status-task.entity';
import { AlertsService } from '../alert/alert.service';
import { User } from '../users/users.entity';

@Injectable()
export class OverdueCasesService {
  private readonly logger = new Logger(OverdueCasesService.name);
  private readonly BATCH_SIZE = 50;

  constructor(
    @InjectRepository(CaseFile)
    private readonly caseFileRepository: Repository<CaseFile>,
    @InjectRepository(SubWorkflowTrackingCaseFile)
    private readonly subWorkflowTrackingCaseFileRepository: Repository<SubWorkflowTrackingCaseFile>,
    @InjectRepository(TrackingCaseFile)
    private readonly trackingCaseFileRepository: Repository<TrackingCaseFile>,
    @InjectRepository(SubWorkflowHeader)
    private readonly subWorkflowHeaderRepository: Repository<SubWorkflowHeader>,
    @InjectRepository(TrackingHeader)
    private readonly trackingHeaderRepository: Repository<TrackingHeader>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(NonWorkingDay)
    private readonly nonWorkingDayRepository: Repository<NonWorkingDay>,
    @InjectRepository(StatusTask)
    private readonly statusTaskRepository: Repository<StatusTask>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly alertsService: AlertsService,
  ) {}

  @Cron('0 2 * * *', {
    name: 'checkOverdueCases',
    timeZone: 'America/Mexico_City',
  })
  async handleOverdueCasesCheck() {
    this.logger.log('Iniciando revisión de casos rezagados...');
    
    try {
      const result = await this.ExecuteOverdueCasesCheck();
      this.logger.log(
        `Revisión de casos rezagados completada. ${result.overdue} casos marcados como rezagados de ${result.checked} revisados. Duración: ${result.duration}ms`
      );
    } catch (error) {
      this.logger.error('Error al revisar casos rezagados:', error);
    }
  }


  async CheckCaseFileOverdue(caseFileId: number): Promise<boolean> {
    try {
      const caseFile = await this.caseFileRepository.findOne({
        where: { id: caseFileId },
        relations: ['authority'],
      });

      if (!caseFile) {
        this.logger.warn(`Caso ${caseFileId} no encontrado para verificación de rezago`);
        return false;
      }

      const today = this.GetTodayDate();
      return await this.ProcessCaseFileOverdue(caseFile, today);
    } catch (error) {
      this.logger.error(`Error al verificar caso ${caseFileId}:`, error);
      return false;
    }
  }


  private async ExecuteOverdueCasesCheck(): Promise<{ checked: number; overdue: number; duration: number }> {
    const startTime = Date.now();
    const today = this.GetTodayDate();
    const caseFiles = await this.GetActiveCaseFiles();
    
    this.logger.log(`Revisando ${caseFiles.length} casos...`);

    const overdueCount = await this.ProcessCaseFilesInBatches(caseFiles, today);
    
    // Obtener casos rezagados y enviar notificaciones
    await this.SendOverdueNotifications();

    const duration = Date.now() - startTime;

    return { checked: caseFiles.length, overdue: overdueCount, duration };
  }


  private GetTodayDate(): Date {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }

  private async GetActiveCaseFiles(): Promise<CaseFile[]> {
    return await this.caseFileRepository.find({
      relations: ['authority'],
      where: [
        { caseStatus: Not('archivado') },
        { caseStatus: IsNull() },
      ],
    });
  }

  private async ProcessCaseFilesInBatches(caseFiles: CaseFile[], today: Date): Promise<number> {
    let overdueCount = 0;

    for (let i = 0; i < caseFiles.length; i += this.BATCH_SIZE) {
      const batch = caseFiles.slice(i, i + this.BATCH_SIZE);
      const results = await Promise.all(
        batch.map(caseFile => this.ProcessCaseFileOverdue(caseFile, today))
      );
      overdueCount += results.filter(r => r).length;
    }

    return overdueCount;
  }

  private async ProcessCaseFileOverdue(caseFile: CaseFile, today: Date): Promise<boolean> {
    try {
      const authorityId = this.GetAuthorityId(caseFile);
      if (!authorityId) {
        return false;
      }

      const nonWorkingDays = await this.GetNonWorkingDays(authorityId);
      const overdueResult = await this.DetermineCaseOverdueStatus(caseFile, authorityId, nonWorkingDays, today);
      
      return await this.UpdateCaseOverdueStatus(caseFile, overdueResult);
    } catch (error) {
      this.logger.error(`Error al revisar caso ${caseFile.id}:`, error);
      return false;
    }
  }

  private GetAuthorityId(caseFile: CaseFile): number | null {
    return caseFile.authority?.id || null;
  }

  private async GetNonWorkingDays(authorityId: number): Promise<NonWorkingDay[]> {
    return await this.nonWorkingDayRepository.find({
      where: { authorityId },
    });
  }

  private async DetermineCaseOverdueStatus(
    caseFile: CaseFile,
    authorityId: number,
    nonWorkingDays: NonWorkingDay[],
    today: Date,
  ): Promise<{ isOverdue: boolean; reason: string }> {
    const checks = [
      await this.CheckSubWorkflowOverdue(caseFile.id, authorityId, nonWorkingDays, today),
      await this.CheckTrackingOverdue(caseFile.id, authorityId, nonWorkingDays, today),
      await this.CheckTasksOverdue(caseFile.id, authorityId, nonWorkingDays, today),
    ];

    const overdueCheck = checks.find(check => check.isOverdue);
    return overdueCheck || { isOverdue: false, reason: '' };
  }

  private async UpdateCaseOverdueStatus(
    caseFile: CaseFile,
    overdueResult: { isOverdue: boolean; reason: string },
  ): Promise<boolean> {
    if (caseFile.isOverdue === overdueResult.isOverdue) {
      return false;
    }

    await this.caseFileRepository.update(caseFile.id, {
      isOverdue: overdueResult.isOverdue,
    });

    this.LogCaseOverdueStatusChange(caseFile, overdueResult);
    return overdueResult.isOverdue;
  }

  private LogCaseOverdueStatusChange(
    caseFile: CaseFile,
    overdueResult: { isOverdue: boolean; reason: string },
  ): void {
    const caseIdentifier = `${caseFile.id} (${caseFile.caseNumber || 'N/A'})`;
    
    if (overdueResult.isOverdue) {
      this.logger.log(`Caso ${caseIdentifier} marcado como rezagado: ${overdueResult.reason}`);
    } else {
      this.logger.log(`Caso ${caseIdentifier} ya no está rezagado`);
    }
  }

  private async CheckSubWorkflowOverdue(
    caseFileId: number,
    authorityId: number,
    nonWorkingDays: NonWorkingDay[],
    today: Date,
  ): Promise<{ isOverdue: boolean; reason: string }> {
    const headersWithLagDays = await this.GetSubWorkflowHeadersWithLagDays(authorityId);
    
    if (headersWithLagDays.length === 0) {
      return { isOverdue: false, reason: '' };
    }

    const lastTrackingByHeader = await this.GetLastSubWorkflowTrackingByHeader(caseFileId, headersWithLagDays);
    return this.CheckHeadersOverdue(headersWithLagDays, lastTrackingByHeader, caseFileId, nonWorkingDays, today, 'Header');
  }

  private async GetSubWorkflowHeadersWithLagDays(authorityId: number): Promise<SubWorkflowHeader[]> {
    return await this.subWorkflowHeaderRepository
      .createQueryBuilder('header')
      .leftJoinAndSelect('header.trackingTable', 'trackingTable')
      .where('header.lagDays IS NOT NULL')
      .andWhere('header.lagDays > 0')
      .andWhere('(header.authorityId = :authorityId OR header.authorityId IS NULL)', { authorityId })
      .getMany();
  }

  private async GetLastSubWorkflowTrackingByHeader(
    caseFileId: number,
    headers: SubWorkflowHeader[],
  ): Promise<Map<number, SubWorkflowTrackingCaseFile>> {
    const headerIds = headers.map(h => h.id);
    
    const trackingRecords = await this.subWorkflowTrackingCaseFileRepository
      .createQueryBuilder('tracking')
      .leftJoinAndSelect('tracking.trackingHeader', 'trackingHeader')
      .where('tracking.caseFileId = :caseFileId', { caseFileId })
      .andWhere('tracking.trackingHeaderId IN (:...headerIds)', { headerIds })
      .orderBy('tracking.updatedAt', 'DESC')
      .getMany();

    return this.GroupTrackingRecordsByHeader(trackingRecords, (record) => record.trackingHeader?.id);
  }

  private async CheckTrackingOverdue(
    caseFileId: number,
    authorityId: number,
    nonWorkingDays: NonWorkingDay[],
    today: Date,
  ): Promise<{ isOverdue: boolean; reason: string }> {
    const headersWithLagDays = await this.GetTrackingHeadersWithLagDays(authorityId);
    
    if (headersWithLagDays.length === 0) {
      return { isOverdue: false, reason: '' };
    }

    const lastTrackingByHeader = await this.GetLastTrackingByHeader(caseFileId, headersWithLagDays);
    return this.CheckHeadersOverdue(headersWithLagDays, lastTrackingByHeader, caseFileId, nonWorkingDays, today, 'Header de tracking');
  }


  private async GetTrackingHeadersWithLagDays(authorityId: number): Promise<TrackingHeader[]> {
    return await this.trackingHeaderRepository
      .createQueryBuilder('header')
      .where('header.lagDays IS NOT NULL')
      .andWhere('header.lagDays > 0')
      .andWhere('header.authorityId = :authorityId', { authorityId })
      .getMany();
  }

  private async GetLastTrackingByHeader(
    caseFileId: number,
    headers: TrackingHeader[],
  ): Promise<Map<number, TrackingCaseFile>> {
    const headerIds = headers.map(h => h.id);
    
    const trackingRecords = await this.trackingCaseFileRepository
      .createQueryBuilder('tracking')
      .leftJoinAndSelect('tracking.trackingHeader', 'trackingHeader')
      .where('tracking.caseFileId = :caseFileId', { caseFileId })
      .andWhere('tracking.trackingHeaderId IN (:...headerIds)', { headerIds })
      .orderBy('tracking.createdAt', 'DESC')
      .getMany();

    return this.GroupTrackingRecordsByHeader(trackingRecords, (record) => record.trackingHeader?.id);
  }

  private GroupTrackingRecordsByHeader<T extends { trackingHeader?: { id?: number } }>(
    trackingRecords: T[],
    getHeaderId: (record: T) => number | undefined,
  ): Map<number, T> {
    const lastTrackingByHeader = new Map<number, T>();
    
    trackingRecords.forEach(record => {
      const headerId = getHeaderId(record);
      if (headerId && !lastTrackingByHeader.has(headerId)) {
        lastTrackingByHeader.set(headerId, record);
      }
    });

    return lastTrackingByHeader;
  }

  private async CheckHeadersOverdue(
    headers: Array<{ id: number; headerName: string; lagDays: number | null }>,
    lastTrackingByHeader: Map<number, SubWorkflowTrackingCaseFile | TrackingCaseFile>,
    caseFileId: number,
    nonWorkingDays: NonWorkingDay[],
    today: Date,
    headerTypeLabel: string,
  ): Promise<{ isOverdue: boolean; reason: string }> {
    for (const header of headers) {
      if (!header.lagDays || header.lagDays <= 0) {
        continue;
      }

      const lastTracking = lastTrackingByHeader.get(header.id);
      const referenceDate = await this.GetReferenceDate(lastTracking, caseFileId);
      const businessDaysElapsed = BusinessDaysUtil.calculateBusinessDays(referenceDate, today, nonWorkingDays);

      if (businessDaysElapsed > header.lagDays) {
        return {
          isOverdue: true,
          reason: `${headerTypeLabel} "${header.headerName}" rezagado: ${businessDaysElapsed} días hábiles transcurridos (límite: ${header.lagDays})`,
        };
      }
    }

    return { isOverdue: false, reason: '' };
  }

  private async GetReferenceDate(
    lastTracking: SubWorkflowTrackingCaseFile | TrackingCaseFile | undefined,
    caseFileId: number,
  ): Promise<Date> {
    if (lastTracking) {
      const trackingDate = (lastTracking as any).trackingDate || (lastTracking as any).updatedAt || lastTracking.createdAt;
      if (trackingDate) {
        const date = new Date(trackingDate);
        date.setHours(0, 0, 0, 0);
        return date;
      }
    }

    const caseFile = await this.caseFileRepository.findOne({
      where: { id: caseFileId },
      select: ['createdAt'],
    });

    const referenceDate = caseFile?.createdAt || new Date();
    referenceDate.setHours(0, 0, 0, 0);
    return referenceDate;
  }

  private async CheckTasksOverdue(
    caseFileId: number,
    authorityId: number,
    nonWorkingDays: NonWorkingDay[],
    today: Date,
  ): Promise<{ isOverdue: boolean; reason: string }> {
    const completedStatusIds = await this.GetCompletedTaskStatusIds();
    const tasks = await this.GetPendingTasksWithDueDate(caseFileId, completedStatusIds);

    if (tasks.length === 0) {
      return { isOverdue: false, reason: '' };
    }

    return this.CheckTasksOverdueStatus(tasks, nonWorkingDays, today);
  }

  private async GetCompletedTaskStatusIds(): Promise<number[]> {
    const completedStatuses = await this.statusTaskRepository
      .createQueryBuilder('status')
      .where('LOWER(status.name) IN (:...names)', {
        names: ['completada', 'cancelada', 'cerrada', 'closed', 'completed', 'cancelled'],
      })
      .getMany();

    return completedStatuses.map(s => s.id);
  }

  private async GetPendingTasksWithDueDate(caseFileId: number, completedStatusIds: number[]): Promise<Task[]> {
    let tasksQuery = this.taskRepository
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.statusTask', 'statusTask')
      .where('task.caseFileId = :caseFileId', { caseFileId })
      .andWhere('task.dueDate IS NOT NULL');

    if (completedStatusIds.length > 0) {
      tasksQuery = tasksQuery.andWhere('(task.statusTaskId IS NULL OR task.statusTaskId NOT IN (:...completedStatusIds))', {
        completedStatusIds,
      });
    }

    return await tasksQuery.getMany();
  }

  private CheckTasksOverdueStatus(
    tasks: Task[],
    nonWorkingDays: NonWorkingDay[],
    today: Date,
  ): { isOverdue: boolean; reason: string } {
    for (const task of tasks) {
      if (!task.dueDate) {
        continue;
      }

      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      if (dueDate < today) {
        const businessDaysOverdue = BusinessDaysUtil.calculateBusinessDays(dueDate, today, nonWorkingDays);

        if (businessDaysOverdue > 0) {
          return {
            isOverdue: true,
            reason: `Tarea "${task.title}" vencida: ${businessDaysOverdue} días hábiles de retraso`,
          };
        }
      }
    }

    return { isOverdue: false, reason: '' };
  }

  async getOverdueCount(): Promise<number> {
    return await this.caseFileRepository.count({
      where: {
        isOverdue: true,
      },
    });
  }

  /**
   * Envía notificaciones a los abogados asignados sobre sus casos rezagados
   */
  private async SendOverdueNotifications(): Promise<void> {
    try {
      // Obtener todos los casos rezagados con sus usuarios asignados
      const overdueCaseFiles = await this.caseFileRepository.find({
        where: { isOverdue: true },
        relations: ['users', 'users.roleMapping', 'users.roleMapping.role'],
        select: ['id', 'caseNumber'],
      });

      if (overdueCaseFiles.length === 0) {
        this.logger.log('No hay casos rezagados para notificar');
        return;
      }

      // Agrupar casos rezagados por usuario (solo abogados)
      const overdueCasesByUser = new Map<number, Array<{ id: number; caseNumber: string | null }>>();

      for (const caseFile of overdueCaseFiles) {
        if (!caseFile.users || caseFile.users.length === 0) {
          continue;
        }

        // Filtrar solo abogados
        const lawyers = caseFile.users.filter(user => {
          const roleName = user.roleMapping?.role?.name || user.role?.name;
          return roleName === 'Abogado';
        });

        for (const lawyer of lawyers) {
          if (!overdueCasesByUser.has(lawyer.id)) {
            overdueCasesByUser.set(lawyer.id, []);
          }
          overdueCasesByUser.get(lawyer.id)!.push({
            id: caseFile.id,
            caseNumber: caseFile.caseNumber,
          });
        }
      }

      // Enviar notificación a cada abogado con sus casos rezagados
      let notificationsSent = 0;
      for (const [userId, cases] of overdueCasesByUser.entries()) {
        try {
          await this.alertsService.CreateOverdueCasesNotification(userId, cases);
          notificationsSent++;
          this.logger.log(
            `Notificación enviada al usuario ${userId} sobre ${cases.length} caso(s) rezagado(s)`
          );
        } catch (error) {
          this.logger.error(
            `Error al enviar notificación al usuario ${userId}: ${error.message}`,
            error.stack
          );
        }
      }

      this.logger.log(
        `Notificaciones de casos rezagados enviadas: ${notificationsSent} notificación(es) a ${overdueCasesByUser.size} abogado(s)`
      );
    } catch (error) {
      this.logger.error('Error al enviar notificaciones de casos rezagados:', error);
    }
  }

  async checkOverdueCasesManually(): Promise<{ checked: number; overdue: number }> {
    this.logger.log('Ejecutando revisión manual de casos rezagados...');
    
    const result = await this.ExecuteOverdueCasesCheck();
    
    this.logger.log(
      `Revisión manual completada. ${result.overdue} casos marcados como rezagados de ${result.checked} revisados. Duración: ${result.duration}ms`
    );

    return {
      checked: result.checked,
      overdue: result.overdue,
    };
  }
}

