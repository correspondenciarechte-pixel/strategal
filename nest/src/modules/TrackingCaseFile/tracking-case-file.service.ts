import { Injectable, Logger, BadRequestException, UnauthorizedException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrackingCaseFile, TrackingValueType } from './entities/tracking-case-file.entity';
import { TrackingHeader } from './entities/tracking-header.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { DocumentsService } from '../document/document.service';
import { OverdueCasesService } from '../overdue-cases/overdue-cases.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface TrackingRecordInput {
  trackingRecordId?: number;
  caseFileId: number;
  trackingHeaderId: number;
  trackingDate?: Date | string | null;
  valueText?: string | null;
  valueType?: TrackingValueType | `${TrackingValueType}`;
  comments?: string;
  generateTask?: boolean;
  sendToPending?: boolean;
  fileIndex?: number;
}

@Injectable()
export class TrackingCaseFilesService {
  private readonly logger = new Logger(TrackingCaseFilesService.name);

  constructor(
    @InjectRepository(TrackingCaseFile)
    private readonly trackingRepository: Repository<TrackingCaseFile>,
    @InjectRepository(TrackingHeader)
    private readonly headerRepository: Repository<TrackingHeader>,
    @InjectRepository(CaseFile)
    private readonly caseFileRepository: Repository<CaseFile>,
    private readonly documentsService: DocumentsService,
    private readonly overdueCasesService: OverdueCasesService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

 
  async FindHeadersByAuthorityAndSubject(
    authorityId: number,
    subjectId: number,
  ): Promise<TrackingHeader[]> {
    return await this.headerRepository.find({
      where: { authorityId, subjectId },
      order: { displayOrder: 'ASC', id: 'ASC' },
    });
  }


  async FindAllByCaseFile(caseFileId: number): Promise<TrackingCaseFile[]> {
    return await this.trackingRepository.find({
      where: { caseFile: { id: caseFileId } },
      relations: ['trackingHeader', 'document', 'updateByUser'],
      order: { createdAt: 'DESC', trackingDate: 'DESC' },
    });
  }


  async BulkSaveWithFiles(
    records: TrackingRecordInput[],
    files: Express.Multer.File[],
    userId: number,
  ): Promise<TrackingCaseFile[]> {
    const savedRecords: TrackingCaseFile[] = [];

    for (const record of records) {
      if (!record.caseFileId || !record.trackingHeaderId) {
        this.logger.warn(
          `Registro omitido: caseFileId (${record.caseFileId}) o trackingHeaderId (${record.trackingHeaderId}) están indefinidos.`,
          record,
        );
        continue;
      }

      try {
        const caseFile = await this.caseFileRepository.findOne({
          where: { id: record.caseFileId },
          relations: ['subject', 'authority'] // Importante para NotificationRules
        });

        if (!caseFile) {
          this.logger.error(`CaseFile ${record.caseFileId} no encontrado`);
          continue;
        }

        const resolvedValueType = this.ResolveValueType(record);
        const normalizedValues = this.NormalizeValueInput(record, resolvedValueType);

        if (!normalizedValues) {
          this.logger.warn(
            `Registro inválido para caseFile ${record.caseFileId}, header ${record.trackingHeaderId}, tipo ${resolvedValueType}.`,
          );
          continue;
        }

        let tracking: TrackingCaseFile | null = null;

        if (record.trackingRecordId) {
          tracking = await this.trackingRepository.findOne({
            where: { id: record.trackingRecordId },
            relations: ['caseFile', 'trackingHeader', 'document'],
          });

          if (!tracking) {
            this.logger.warn(
              `Tracking record ${record.trackingRecordId} no encontrado; se buscará uno existente o se creará uno nuevo.`,
            );
          } else if (
            tracking.caseFile?.id !== record.caseFileId ||
            tracking.trackingHeader?.id !== record.trackingHeaderId
          ) {
            this.logger.warn(
              `Tracking record ${record.trackingRecordId} no coincide con el expediente o header. Se buscará uno existente o se creará uno nuevo.`,
            );
            tracking = null;
          }
        }

        if (!tracking) {
          tracking = await this.trackingRepository.findOne({
            where: {
              caseFile: { id: record.caseFileId },
              trackingHeader: { id: record.trackingHeaderId },
            },
            relations: ['caseFile', 'trackingHeader', 'document'],
            order: { createdAt: 'DESC' },
          });

          if (tracking) {
            this.logger.log(`Encontrado seguimiento existente: ID ${tracking.id} para Case ${record.caseFileId}, Header ${record.trackingHeaderId}`);
          }
        }

        let uploadedDocumentId: number | null = null;
        if (record.fileIndex !== undefined && files[record.fileIndex]) {
          const file = files[record.fileIndex];
          const uploadedDoc = await this.documentsService.CreateWithType(
            {
              documentTypeName: 'Seguimiento',
              observations: record.comments || `Documento: ${file.originalname}`,
              caseFile: { id: record.caseFileId } as any,
            },
            file,
            record.caseFileId,
            userId,
          );
          uploadedDocumentId = uploadedDoc.id;
        }

        if (tracking) {
          tracking.trackingDate = normalizedValues.trackingDate;
          tracking.valueText = normalizedValues.valueText;
          tracking.valueType = resolvedValueType;
          tracking.comments = record.comments ?? tracking.comments;
          tracking.updateByUser = { id: userId } as any;
          if (uploadedDocumentId) {
            tracking.document = { id: uploadedDocumentId } as any;
          }
          tracking = await this.trackingRepository.save(tracking);
          
          tracking = await this.trackingRepository.findOne({
            where: { id: tracking.id },
            relations: ['caseFile', 'trackingHeader', 'document', 'document.file', 'document.documentType'],
          });
          
          this.logger.log(`Actualizado: Case ${record.caseFileId}, Header ${record.trackingHeaderId}`);
        } else {
          tracking = this.trackingRepository.create({
            caseFile: { id: record.caseFileId } as any,
            trackingHeader: { id: record.trackingHeaderId } as any,
            trackingDate: normalizedValues.trackingDate,
            valueText: normalizedValues.valueText,
            valueType: resolvedValueType,
            comments: record.comments,
            updateByUser: { id: userId } as any,
            document: uploadedDocumentId
              ? ({ id: uploadedDocumentId } as any)
              : null,
          });
          tracking = await this.trackingRepository.save(tracking);
          
          tracking = await this.trackingRepository.findOne({
            where: { id: tracking.id },
            relations: ['caseFile', 'trackingHeader', 'document', 'document.file', 'document.documentType'],
          });
        }

        if (tracking) {
          this.eventEmitter.emit('workflow.value_updated', {
            tableId: 'tracking',
            headerId: tracking.trackingHeader.id,
            caseFileId: tracking.caseFile.id,
            subjectId: caseFile.subject?.id,
            authId: caseFile.authority?.id,
            newValue: tracking.valueText || tracking.trackingDate,
            userId: userId,
            numeroExpediente: caseFile.caseNumber,
            nombreCliente: 'Cliente' 
          });
        }

        savedRecords.push(tracking!);

      } catch (error: any) {
        this.logger.error(
          `Error al procesar registro para CaseFile ${record.caseFileId}: ${error.message}`,
          error.stack,
        );
        continue;
      }
    }

    const uniqueCaseFileIds = [...new Set(records.map(r => r.caseFileId))];
    this.VerifyOverdueStatusForCases(uniqueCaseFileIds).catch(error => {
      this.logger.error('Error al verificar estado de rezago después de guardar:', error);
    });

    return savedRecords;
  }

  private async VerifyOverdueStatusForCases(caseFileIds: number[]): Promise<void> {
    for (const caseFileId of caseFileIds) {
      try {
        await this.overdueCasesService.CheckCaseFileOverdue(caseFileId);
      } catch (error) {
        this.logger.error(`Error al verificar rezago para caso ${caseFileId}:`, error);
      }
    }
  }


  async GetCaseFileHistory(caseFileId: number) {
    const trackings = await this.FindAllByCaseFile(caseFileId);

    const groupedByHeader = trackings.reduce((acc, tracking) => {
      const headerName = tracking.trackingHeader?.headerName || 'Sin header';
      if (!acc[headerName]) acc[headerName] = [];
      acc[headerName].push(tracking);
      return acc;
    }, {} as Record<string, TrackingCaseFile[]>);

    return {
      caseFileId,
      totalRecords: trackings.length,
      byHeader: groupedByHeader,
      timeline: trackings,
    };
  }



  ValidateUser(user: any): void {
    if (!user || !user.id) {
      throw new UnauthorizedException('Usuario no autenticado');
    }
  }

  HandleControllerError(error: any): never {
    this.logger.error(`Error en controlador: ${error.message}`, error.stack);
    
    if (error instanceof BadRequestException || 
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException ||
        error instanceof NotFoundException) {
      throw error;
    }
    
    throw new BadRequestException(`Error interno del servidor: ${error.message}`);
  }

  private ResolveValueType(record: TrackingRecordInput): TrackingValueType {
    if (record.valueType && Object.values(TrackingValueType).includes(record.valueType as TrackingValueType)) {
      return record.valueType as TrackingValueType;
    }

    if (record.trackingDate) {
      return TrackingValueType.DATE;
    }

    return TrackingValueType.TEXT;
  }

  private NormalizeValueInput(
    record: TrackingRecordInput,
    type: TrackingValueType,
  ): { trackingDate: Date | null; valueText: string | null } | null {
    if (type === TrackingValueType.DATE) {
      if (!record.trackingDate) {
        return null;
      }

      const parsed =
        typeof record.trackingDate === 'string'
          ? new Date(record.trackingDate)
          : record.trackingDate;

      if (Number.isNaN(parsed?.getTime?.())) {
        return null;
      }

      return { trackingDate: parsed, valueText: null };
    }

    const valueText = (record.valueText ?? '').trim();
    if (!valueText) {
      return null;
    }

    return { trackingDate: null, valueText };
  }
}