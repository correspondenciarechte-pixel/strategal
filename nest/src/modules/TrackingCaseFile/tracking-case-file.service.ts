import { Injectable, Logger, BadRequestException, UnauthorizedException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrackingCaseFile } from './entities/tracking-case-file.entity';
import { TrackingHeader } from './entities/tracking-header.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { DocumentsService } from '../document/document.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface TrackingRecordInput {
  caseFileId: number;
  trackingHeaderId: number;
  trackingDate: Date | string;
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
    private eventEmitter: EventEmitter2,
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
      order: { trackingDate: 'DESC' },
    });
  }


  async BulkSaveWithFiles(
    records: TrackingRecordInput[],
    files: Express.Multer.File[],
    userId: number,
  ): Promise<TrackingCaseFile[]> {
    const savedRecords: TrackingCaseFile[] = [];

    for (const record of records) {
      try {
        const caseFile = await this.caseFileRepository.findOne({
          where: { id: record.caseFileId },
        });

        if (!caseFile) {
          this.logger.error(`CaseFile ${record.caseFileId} no encontrado`);
          continue;
        }

        let tracking = await this.trackingRepository.findOne({
          where: {
            caseFile: { id: record.caseFileId },
            trackingHeader: { id: record.trackingHeaderId },
          },
        });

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
            caseFile.caseNumber,
            userId
          );

          uploadedDocumentId = uploadedDoc.id;
          this.logger.log(` Archivo subido: ${file.originalname}`);
        }

        const trackingDate =
          typeof record.trackingDate === 'string'
            ? new Date(record.trackingDate)
            : record.trackingDate;

        if (tracking) {
          tracking.trackingDate = trackingDate;
          tracking.comments = record.comments || tracking.comments;
          tracking.updateByUser = { id: userId } as any;
          if (uploadedDocumentId) tracking.document = { id: uploadedDocumentId } as any;
          tracking = await this.trackingRepository.save(tracking);
         this.logger.warn(`PRUEBA DE LOG: ACTUALIZADO CON ÉXITO Case ${record.caseFileId}`);
        } else {
          tracking = this.trackingRepository.create({
            caseFile: { id: record.caseFileId } as any,
            trackingHeader: { id: record.trackingHeaderId } as any,
            trackingDate,
            comments: record.comments,
            updateByUser: { id: userId } as any,
            document: uploadedDocumentId ? ({ id: uploadedDocumentId } as any) : null,
          });
          tracking = await this.trackingRepository.save(tracking);
          this.logger.log(`Creado: Case ${record.caseFileId}`);
        }

        try {
          const header = await this.headerRepository.findOne({
            where: { id: record.trackingHeaderId },
          });

          if (header) {
            const eventKey = header.headerName;

            this.logger.warn(
              `[DEBUG] Cabecera encontrada, usando como eventKey: '${eventKey}'`,
            );

            if (eventKey) {
              const payload = {
                trackingRecord: tracking,
                caseFile: caseFile,
              };
              this.eventEmitter.emit(eventKey, payload);
              this.logger.log(
                `Evento emitido: '${eventKey}' para Case ${record.caseFileId}`,
              );
            }
          } else {
            this.logger.error(
              `[DEBUG] No se encontró cabecera (Header) con ID: ${record.trackingHeaderId}`,
            );
          }
        } catch (eventError) {
          this.logger.error(
            `Error al emitir evento de tracking: ${eventError.message}`,
            eventError.stack,
          );
        }

        savedRecords.push(tracking);
      } catch (error) {
        this.logger.error(`Error: ${error.message}`);
        throw error;
      }
    }

    return savedRecords;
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
}