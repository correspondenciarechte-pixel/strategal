import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubWorkflowTrackingCaseFile, SubWorkflowValueType } from './entities/sub-workflow-tracking-case-file.entity';
import { SubWorkflowTable } from '../sub-workflow-tables/entities/sub-workflow-table.entity';
import { SubWorkflowHeader } from '../sub-workflow-tables/entities/sub-workflow-header.entity';
import { SubWorkflowTableChange } from './entities/sub-workflow-table-change.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { TrackingHeader } from '../TrackingCaseFile/entities/tracking-header.entity';
import { CreateSubWorkflowStatusDto } from './dto/create-sub-workflow-status.dto';
import { CreateSubWorkflowTableChangeDto } from './dto/create-sub-workflow-table-change.dto';
import { DocumentsService } from '../document/document.service';
import { OverdueCasesService } from '../overdue-cases/overdue-cases.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface FetchTableDataParams {
  tableId?: number;
  tableName?: string;
  search?: string;
  page?: number;
  limit?: number;
  isDirectAppeal?: boolean | null;
  roomId?: number;
  isOverdue?: boolean | null;
}

interface SubWorkflowCellEntryDto {
  id: number;
  valueType: SubWorkflowValueType;
  valueText?: string | null;
  rawDate?: string | null;
  displayValue: string;
  createdAt?: string | null;
}

interface SubWorkflowTableData {
  tableId: number;
  tableName: string;
  description?: string;
  headers: SubWorkflowHeader[];
  rows: Array<{
    caseFileId: number;
    expediente?: string;
    nombreCliente?: string;
    clientId?: number;
    isOverdue?: boolean;
    room?: { id: number; roomName: string; roomNumber?: number | null } | null;
    values: Record<string, SubWorkflowCellEntryDto[]>;
  }>;
  totalResults: number;
  page: number;
  limit: number;
  totalPages: number;
  changes?: Array<{
    id: number;
    caseFileId: number;
    fromTableName?: string;
    toTableName: string;
    fromHeaderName?: string;
    comments?: string;
    createdAt: Date;
    changedByUser?: { id: number; firstName: string; lastName: string };
  }>;
}

@Injectable()
export class SubWorkflowTrackingCaseFileService {
  private readonly logger = new Logger(SubWorkflowTrackingCaseFileService.name);

  constructor(
    @InjectRepository(SubWorkflowTrackingCaseFile)
    private readonly subWorkflowTrackingCaseFileRepository: Repository<SubWorkflowTrackingCaseFile>,
    @InjectRepository(SubWorkflowTable)
    private readonly subWorkflowTableRepository: Repository<SubWorkflowTable>,
    @InjectRepository(SubWorkflowTableChange)
    private readonly subWorkflowTableChangeRepository: Repository<SubWorkflowTableChange>,
    @InjectRepository(CaseFile)
    private readonly caseFileRepository: Repository<CaseFile>,
    @InjectRepository(SubWorkflowHeader)
    private readonly subWorkflowHeaderRepository: Repository<SubWorkflowHeader>,
    @InjectRepository(TrackingHeader)
    private readonly trackingHeaderRepository: Repository<TrackingHeader>,
    private readonly documentsService: DocumentsService,
    private readonly overdueCasesService: OverdueCasesService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async FetchTableData(params: FetchTableDataParams): Promise<SubWorkflowTableData> {
    const { tableId, tableName, search, page, limit, isDirectAppeal, roomId, isOverdue } = params;

    const table = await this.FindTableByIdOrName(tableId, tableName);
    if (!table) {
      throw new BadRequestException('Tabla de sub-workflow no encontrada');
    }

    const headers = (table.headers ?? []).sort((a, b) => a.displayOrder - b.displayOrder);
    const headerIds = headers.map(header => header.id);

    const pagination = this.CalculatePagination(page, limit);
    const normalizedSearch = search?.trim().toLowerCase() ?? '';

    if (headerIds.length === 0) {
      return this.CreateEmptyTableData(table, headers, pagination.limit);
    }

    const caseFileIdsFromChanges = await this.GetCaseFileIdsInTable(table.id);
    if (caseFileIdsFromChanges.length === 0) {
      return this.CreateEmptyTableData(table, headers, pagination.limit);
    }

    let filteredCaseFileIds = normalizedSearch.length > 0
      ? await this.FilterCaseFilesBySearch(caseFileIdsFromChanges, table.id, normalizedSearch)
      : caseFileIdsFromChanges;

    if (isOverdue !== undefined && isOverdue !== null) {
      filteredCaseFileIds = await this.FilterCaseFilesByOverdue(filteredCaseFileIds, isOverdue);
    }

    const totalResults = filteredCaseFileIds.length;
    const totalPages = totalResults === 0 ? 0 : Math.ceil(totalResults / pagination.limit);
    const safePage = totalPages === 0 ? 1 : Math.min(pagination.page, totalPages);
    const skip = (safePage - 1) * pagination.limit;

    const paginatedCaseFileIds = filteredCaseFileIds.slice(skip, skip + pagination.limit);

    const trackingRecords = await this.subWorkflowTrackingCaseFileRepository
      .createQueryBuilder('tracking')
      .innerJoin('tracking.trackingTable', 'table')
      .innerJoin('tracking.trackingHeader', 'trackingHeader')
      .leftJoinAndSelect('tracking.caseFile', 'caseFile')
      .leftJoinAndSelect('tracking.trackingHeader', 'header')
      .where('table.id = :tableId', { tableId: table.id })
      .andWhere('tracking.caseFileId IN (:...caseFileIds)', { caseFileIds: paginatedCaseFileIds })
      .andWhere('trackingHeader.id IN (:...headerIds)', { headerIds })
      .getMany();

    const caseFileIds = paginatedCaseFileIds;
    const trackingMap = this.GroupTrackingRecordsByCaseFileId(trackingRecords);

    const rowsMap = this.BuildRowsMap(caseFileIds, trackingMap);

    const caseFileQueryBuilder = this.caseFileRepository
      .createQueryBuilder('caseFile')
      .leftJoinAndSelect('caseFile.client', 'client')
      .leftJoinAndSelect('caseFile.room', 'room')
      .where('caseFile.id IN (:...caseFileIds)', { caseFileIds })
      .select([
        'caseFile.id',
        'caseFile.caseNumber',
        'caseFile.isOverdue',
        'room.id',
        'room.roomName',
        'room.roomNumber',
        'client.id',
        'client.name',
      ]);

    if (isDirectAppeal !== undefined && isDirectAppeal !== null) {
      caseFileQueryBuilder.andWhere('caseFile.isDirectAppeal = :isDirectAppeal', { isDirectAppeal });
    }

    if (roomId) {
      caseFileQueryBuilder.andWhere('caseFile.roomId = :roomId', { roomId });
    }

    const caseFiles = await caseFileQueryBuilder.getMany();

    const caseFileInfoMap = new Map<number, {
      caseNumber: string;
      clientId?: number;
      clientName?: string;
      isOverdue?: boolean;
      room?: { id: number; roomName: string; roomNumber?: number | null } | null;
    }>();
    caseFiles.forEach(cf => {
      const client = (cf as any).client;
      const room = (cf as any).room;
      caseFileInfoMap.set(cf.id, {
        caseNumber: cf.caseNumber || 'N/A',
        clientId: client?.id,
        clientName: client?.name || 'Sin cliente',
        isOverdue: cf.isOverdue || false,
        room: room
          ? { id: room.id, roomName: room.roomName, roomNumber: room.roomNumber }
          : null,
      });
    });

    const rows = caseFileIds.map(caseFileId => {
      const caseFileInfo = caseFileInfoMap.get(caseFileId);
      return {
      caseFileId,
        expediente: caseFileInfo?.caseNumber,
        nombreCliente: caseFileInfo?.clientName,
        clientId: caseFileInfo?.clientId,
        isOverdue: caseFileInfo?.isOverdue || false,
        room: caseFileInfo?.room ?? null,
      values: rowsMap.get(caseFileId) ?? {},
      };
    });

    let changes: any[] = [];
    if (caseFileIds.length > 0) {
      // Solo mostrar cambios activos en la vista de la tabla
      const recentChanges = await this.subWorkflowTableChangeRepository
        .createQueryBuilder('change')
        .leftJoinAndSelect('change.changedByUser', 'changedByUser')
        .where('change.caseFileId IN (:...caseFileIds)', { caseFileIds })
        .andWhere('(change.fromTrackingTableId = :tableId OR change.toTrackingTableId = :tableId)', { tableId: table.id })
        .andWhere('change.isActive = :isActive', { isActive: true })
        .orderBy('change.createdAt', 'DESC')
        .take(10)
        .getMany();

      changes = recentChanges.map(change => ({
        id: change.id,
        caseFileId: this.ExtractCaseFileIdFromChange(change),
        fromTableName: change.fromTableName,
        toTableName: change.toTableName,
        fromHeaderName: change.fromHeaderName,
        comments: change.comments,
        createdAt: change.createdAt,
        changedByUser: change.changedByUser
          ? {
              id: change.changedByUser.id,
              firstName: change.changedByUser.firstName,
              lastName: change.changedByUser.lastName,
            }
          : undefined,
      }));
    }

    return {
      tableId: table.id,
      tableName: table.tableName,
      description: table.description,
      headers,
      rows,
      totalResults,
      page: safePage,
      limit: pagination.limit,
      totalPages,
      changes,
    };
  }


  private async FindTableByIdOrName(tableId?: number, tableName?: string): Promise<SubWorkflowTable | null> {
    if (tableId) {
      return this.subWorkflowTableRepository.findOne({
        where: { id: tableId },
        relations: ['headers', 'authority', 'subject'],
      });
    }
    if (tableName) {
      return this.subWorkflowTableRepository.findOne({
        where: { tableName },
        relations: ['headers', 'authority', 'subject'],
      });
    }
    return null;
  }

  private CalculatePagination(page?: number, limit?: number): { page: number; limit: number } {
    const pageNumber = Number.isFinite(Number(page)) && Number(page) > 0 ? Math.floor(Number(page)) : 1;
    const limitCandidate = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.floor(Number(limit)) : 10;
    const limitNumber = Math.min(limitCandidate, 100);
    return { page: pageNumber, limit: limitNumber };
  }

  private CreateEmptyTableData(
    table: SubWorkflowTable,
    headers: SubWorkflowHeader[],
    limit: number,
  ): SubWorkflowTableData {
      return {
        tableId: table.id,
        tableName: table.tableName,
        description: table.description,
        headers,
        rows: [],
        totalResults: 0,
        page: 1,
      limit,
        totalPages: 0,
      changes: [],
    };
  }

  private async GetCaseFileIdsInTable(tableId: number): Promise<number[]> {
    // Solo obtener movimientos activos para determinar qué expedientes están en la tabla
    const allChanges = await this.subWorkflowTableChangeRepository
      .createQueryBuilder('change')
      .leftJoinAndSelect('change.caseFile', 'caseFile')
      .leftJoinAndSelect('change.toTrackingTable', 'toTrackingTable')
      .where('change.isActive = :isActive', { isActive: true })
      .orderBy('change.createdAt', 'DESC')
      .getMany();

    const latestChangesByCaseFile = this.GetLatestChangesByCaseFile(allChanges);
    const caseFilesInTable = Array.from(latestChangesByCaseFile.entries())
      .filter(([, change]) => this.GetTrackingTableId(change) === tableId)
      .sort(([, changeA], [, changeB]) => {
        const dateA = changeA.createdAt?.getTime() || 0;
        const dateB = changeB.createdAt?.getTime() || 0;
        return dateB - dateA;
      });

    return caseFilesInTable.map(([caseFileId]) => caseFileId);
  }

  private GetLatestChangesByCaseFile(
    changes: SubWorkflowTableChange[],
  ): Map<number, SubWorkflowTableChange> {
    const latestChanges = new Map<number, SubWorkflowTableChange>();
    changes.forEach(change => {
      const caseFileId = this.ExtractCaseFileIdFromChange(change);
      if (caseFileId && !latestChanges.has(caseFileId)) {
        latestChanges.set(caseFileId, change);
      }
    });
    return latestChanges;
  }

  private async FilterCaseFilesBySearch(
    caseFileIds: number[],
    tableId: number,
    searchTerm: string,
  ): Promise<number[]> {
    const [searchChanges, searchTrackingRecords] = await Promise.all([
      this.SearchInChanges(caseFileIds, searchTerm),
      this.SearchInTrackingRecords(caseFileIds, tableId, searchTerm),
    ]);

      const searchCaseFileIds = new Set<number>();
      searchChanges.forEach(change => {
        const caseFileId = this.ExtractCaseFileIdFromChange(change);
        if (caseFileId) searchCaseFileIds.add(caseFileId);
      });
      searchTrackingRecords.forEach(tracking => {
        const caseFileId = this.ExtractCaseFileIdFromTracking(tracking);
        if (caseFileId) searchCaseFileIds.add(caseFileId);
      });

    return Array.from(searchCaseFileIds);
  }

  private async FilterCaseFilesByOverdue(
    caseFileIds: number[],
    isOverdue: boolean,
  ): Promise<number[]> {
    if (caseFileIds.length === 0) {
      return [];
    }

    const caseFiles = await this.caseFileRepository
      .createQueryBuilder('caseFile')
      .where('caseFile.id IN (:...caseFileIds)', { caseFileIds })
      .andWhere('caseFile.isOverdue = :isOverdue', { isOverdue })
      .select(['caseFile.id'])
      .getMany();

    return caseFiles.map(cf => cf.id);
  }

  private async SearchInChanges(caseFileIds: number[], searchTerm: string): Promise<SubWorkflowTableChange[]> {
    return this.subWorkflowTableChangeRepository
      .createQueryBuilder('change')
      .leftJoinAndSelect('change.caseFile', 'caseFile')
      .where('change.caseFileId IN (:...caseFileIds)', { caseFileIds })
      .andWhere(
        '(LOWER(change.toTableName) LIKE :search OR LOWER(change.fromTableName) LIKE :search OR LOWER(change.comments) LIKE :search)',
        { search: `%${searchTerm}%` },
      )
      .getMany();
  }

  private async SearchInTrackingRecords(
    caseFileIds: number[],
    tableId: number,
    searchTerm: string,
  ): Promise<SubWorkflowTrackingCaseFile[]> {
    return this.subWorkflowTrackingCaseFileRepository
      .createQueryBuilder('tracking')
      .leftJoinAndSelect('tracking.caseFile', 'caseFile')
      .leftJoinAndSelect('tracking.trackingHeader', 'trackingHeader')
      .where('tracking.caseFileId IN (:...caseFileIds)', { caseFileIds })
      .andWhere('tracking.trackingTableId = :tableId', { tableId })
      .andWhere(
        '(' +
          'LOWER(tracking.trackingHeader.headerName) LIKE :search OR ' +
          'LOWER(tracking.comments) LIKE :search OR ' +
          'LOWER(tracking.valueText) LIKE :search' +
        ')',
        { search: `%${searchTerm}%` },
      )
      .getMany();
  }

  private ExtractCaseFileIds(trackingRecords: SubWorkflowTrackingCaseFile[]): number[] {
    return trackingRecords
      .map(tracking => this.ExtractCaseFileIdFromTracking(tracking))
      .filter((id): id is number => id !== null && Number.isFinite(id));
  }

  private GroupTrackingRecordsByCaseFileId(
    trackingRecords: SubWorkflowTrackingCaseFile[],
  ): Map<number, SubWorkflowTrackingCaseFile[]> {
    const trackingMap = new Map<number, SubWorkflowTrackingCaseFile[]>();
    trackingRecords.forEach(tracking => {
      const caseFileId = this.ExtractCaseFileIdFromTracking(tracking);
      if (caseFileId) {
        if (!trackingMap.has(caseFileId)) {
          trackingMap.set(caseFileId, []);
        }
        trackingMap.get(caseFileId)!.push(tracking);
      }
    });
    return trackingMap;
  }

  private BuildRowsMap(
    caseFileIds: number[],
    trackingMap: Map<number, SubWorkflowTrackingCaseFile[]>,
  ): Map<number, Record<string, SubWorkflowCellEntryDto[]>> {
    const rowsMap = new Map<number, Record<string, SubWorkflowCellEntryDto[]>>();

    caseFileIds.forEach(caseFileId => {
      rowsMap.set(caseFileId, {});
    });

    trackingMap.forEach((trackingRecords, caseFileId) => {
      const values = rowsMap.get(caseFileId) || {};
      trackingRecords.forEach(tracking => {
        const headerName = tracking.trackingHeader?.headerName;
        if (!headerName) {
          return;
        }

        if (!values[headerName]) {
          values[headerName] = [];
        }

        values[headerName].push(this.MapTrackingToCellEntry(tracking));
      });

      Object.keys(values).forEach(header => {
        values[header].sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        });
      });

      rowsMap.set(caseFileId, values);
    });

    return rowsMap;
  }

  private MapTrackingToCellEntry(tracking: SubWorkflowTrackingCaseFile): SubWorkflowCellEntryDto {
    const valueType = tracking.valueType || SubWorkflowValueType.DATE;
    const rawDate = tracking.trackingDate ? tracking.trackingDate.toISOString() : null;
    const displayValue =
      valueType === SubWorkflowValueType.TEXT
        ? tracking.valueText || tracking.comments || '-'
        : this.FormatDateToDisplay(tracking.trackingDate) || '-';

    return {
      id: tracking.id,
      valueType,
      valueText: tracking.valueText || null,
      rawDate,
      displayValue,
      createdAt: tracking.createdAt ? tracking.createdAt.toISOString() : null,
    };
  }

  private ExtractCaseFileIdFromChange(change: SubWorkflowTableChange): number | null {
    const caseFileId = typeof change.caseFile === 'object' && change.caseFile?.id
      ? change.caseFile.id
      : (change as any).caseFileId;
    return caseFileId && Number.isFinite(caseFileId) ? caseFileId : null;
  }

  private ExtractCaseFileIdFromTracking(tracking: SubWorkflowTrackingCaseFile): number | null {
    const caseFileId = typeof tracking.caseFile === 'object' && tracking.caseFile?.id
      ? tracking.caseFile.id
      : (tracking as any).caseFileId;
    return caseFileId && Number.isFinite(caseFileId) ? caseFileId : null;
  }

  private GetTrackingTableId(change: SubWorkflowTableChange): number | null {
    const toTableId = typeof change.toTrackingTable === 'object' && change.toTrackingTable?.id
      ? change.toTrackingTable.id
      : (change as any).toTrackingTableId;
    return toTableId && Number.isFinite(toTableId) ? toTableId : null;
  }

  async CreateOrUpdateStatus(
    dto: CreateSubWorkflowStatusDto, 
    userId?: number,
    file?: Express.Multer.File
  ): Promise<SubWorkflowTrackingCaseFile> {
    const { caseFile, trackingTable, trackingHeader } = await this.ValidateStatusEntities(dto);
    const { lastChange, previousTracking } = await this.GetTrackingContext(dto);

    let existingTracking: SubWorkflowTrackingCaseFile | null = null;
    if (dto.trackingRecordId) {
      existingTracking = await this.subWorkflowTrackingCaseFileRepository.findOne({
        where: { id: dto.trackingRecordId },
        relations: ['caseFile', 'trackingTable', 'trackingHeader'],
      });

      if (!existingTracking) {
        throw new NotFoundException(`Registro de sub-workflow con ID ${dto.trackingRecordId} no encontrado`);
      }

      if (
        existingTracking.caseFile?.id !== dto.caseFileId ||
        existingTracking.trackingTable?.id !== dto.trackingTableId ||
        existingTracking.trackingHeader?.id !== dto.trackingHeaderId
      ) {
        throw new BadRequestException('El registro no pertenece al expediente/header especificado.');
      }
    }

    const resolvedValueType =
      dto.valueType ||
      (dto.trackingDate ? SubWorkflowValueType.DATE : SubWorkflowValueType.TEXT);

    const normalizedValues = this.NormalizeValueInput(dto, resolvedValueType);

    let uploadedDocumentId: number | null = null;
    if (file) {
      const uploadedDoc = await this.documentsService.CreateWithType(
        {
          documentTypeName: 'Seguimiento',
          observations: dto.comments || `Documento de workflow: ${file.originalname}`,
          caseFile: { id: dto.caseFileId } as any,
        },
        file,
        dto.caseFileId,
        userId
      );
      uploadedDocumentId = uploadedDoc.id;
    }

    const savedTracking = await this.SaveOrUpdateTracking(
      existingTracking,
      caseFile,
      trackingTable,
      trackingHeader,
      normalizedValues.trackingDate,
      normalizedValues.valueText,
      resolvedValueType,
      userId,
      uploadedDocumentId,
      dto.comments,
    );

    this.eventEmitter.emit('workflow.value_updated', {
        tableId: trackingTable.id,     
        headerId: trackingHeader.id, 
        caseFileId: caseFile.id,
        
        subjectId: caseFile.subject?.id,
        authId: caseFile.authority?.id,
        
        newValue: normalizedValues.valueText || normalizedValues.trackingDate,
        userId: userId,
        numeroExpediente: caseFile.caseNumber,
        nombreCliente: 'Cliente'
    });

    await this.CreateTableChangeIfNeeded(
      lastChange,
      previousTracking,
      caseFile,
      trackingTable,
      trackingHeader,
      dto.trackingTableId,
      userId,
    );

    // Verificar estado de rezago después de actualizar (de forma asíncrona, sin bloquear)
    this.overdueCasesService.CheckCaseFileOverdue(dto.caseFileId).catch(error => {
      this.logger.error(`Error al verificar estado de rezago para caso ${dto.caseFileId}:`, error);
    });

    return savedTracking;
  }

  private async ValidateStatusEntities(dto: CreateSubWorkflowStatusDto) {
    const [caseFile, trackingTable, trackingHeader] = await Promise.all([
      this.caseFileRepository.findOne({ where: { id: dto.caseFileId } }),
      this.subWorkflowTableRepository.findOne({ where: { id: dto.trackingTableId } }),
      this.subWorkflowHeaderRepository.findOne({ 
        where: { id: dto.trackingHeaderId },
        relations: ['subject', 'authority', 'trackingTable'],
      }),
    ]);

    if (!caseFile) {
      throw new NotFoundException(`Expediente con ID ${dto.caseFileId} no encontrado`);
    }
    if (!trackingTable) {
      throw new NotFoundException(`Tabla de sub-workflow con ID ${dto.trackingTableId} no encontrada`);
    }
    if (!trackingHeader) {
      throw new NotFoundException(`Header de sub-workflow con ID ${dto.trackingHeaderId} no encontrado`);
    }
    
    if (trackingHeader.trackingTable?.id !== dto.trackingTableId) {
      throw new BadRequestException(
        `El header con ID ${dto.trackingHeaderId} no pertenece a la tabla de sub-workflow con ID ${dto.trackingTableId}`
      );
    }

    return { caseFile, trackingTable, trackingHeader };
  }

  private async GetTrackingContext(dto: CreateSubWorkflowStatusDto) {
    const lastChange = await this.subWorkflowTableChangeRepository.findOne({
      where: { caseFile: { id: dto.caseFileId } },
      order: { createdAt: 'DESC' },
      relations: ['fromTrackingTable', 'toTrackingTable', 'fromTrackingHeader', 'toTrackingHeader'],
    });

    const previousTracking = lastChange
      ? await this.subWorkflowTrackingCaseFileRepository.findOne({
          where: {
            caseFile: { id: dto.caseFileId },
            trackingTable: { id: lastChange.toTrackingTable?.id || dto.trackingTableId },
          },
          relations: ['trackingTable', 'trackingHeader'],
        })
      : null;

    return { lastChange, previousTracking };
  }

  private NormalizeValueInput(
    dto: CreateSubWorkflowStatusDto,
    valueType: SubWorkflowValueType,
  ): { trackingDate: Date | null; valueText: string | null } {
    if (valueType === SubWorkflowValueType.DATE) {
      const trackingDate = dto.trackingDate
        ? dto.trackingDate instanceof Date
          ? dto.trackingDate
          : new Date(dto.trackingDate)
        : new Date();

      if (Number.isNaN(trackingDate.getTime())) {
        throw new BadRequestException('trackingDate inválido');
      }

      return { trackingDate, valueText: null };
    }

    const valueText = dto.valueText ?? dto.comments ?? null;
    if (!valueText || !valueText.trim()) {
      throw new BadRequestException('valueText es requerido para registros de texto');
    }

    return { trackingDate: null, valueText: valueText.trim() };
  }

  private async SaveOrUpdateTracking(
    existingTracking: SubWorkflowTrackingCaseFile | null,
    caseFile: CaseFile,
    trackingTable: SubWorkflowTable,
    trackingHeader: SubWorkflowHeader,
    trackingDate: Date | null,
    valueText: string | null,
    valueType: SubWorkflowValueType,
    userId?: number,
    documentId?: number | null,
    comments?: string,
  ): Promise<SubWorkflowTrackingCaseFile> {
    if (existingTracking) {
      existingTracking.trackingDate = trackingDate || null;
      existingTracking.valueText = valueType === SubWorkflowValueType.TEXT ? valueText : null;
      existingTracking.valueType = valueType;
      existingTracking.updatedByUser = userId ? ({ id: userId } as any) : undefined;
      existingTracking.comments = comments ?? existingTracking.comments;
      if (documentId !== undefined) {
        existingTracking.document = documentId ? ({ id: documentId } as any) : undefined;
      }
      return this.subWorkflowTrackingCaseFileRepository.save(existingTracking);
    }

    const newTracking = this.subWorkflowTrackingCaseFileRepository.create({
      caseFile,
      trackingTable,
      trackingHeader,
      trackingDate: trackingDate || undefined,
      valueText: valueType === SubWorkflowValueType.TEXT ? valueText : null,
      valueType,
      updatedByUser: userId ? ({ id: userId } as any) : undefined,
      document: documentId ? ({ id: documentId } as any) : undefined,
      comments,
    });

    return this.subWorkflowTrackingCaseFileRepository.save(newTracking);
  }


  private async CreateTableChangeIfNeeded(
    lastChange: SubWorkflowTableChange | null,
    previousTracking: SubWorkflowTrackingCaseFile | null,
    caseFile: CaseFile,
    trackingTable: SubWorkflowTable,
    trackingHeader: SubWorkflowHeader,
    trackingTableId: number,
    userId?: number,
  ): Promise<void> {
    const hasTableChanged = lastChange && lastChange.toTrackingTable?.id !== trackingTableId;
    const isFirstChange = !lastChange;

    if (!hasTableChanged && !isFirstChange) {
      return;
    }

    const changeData = isFirstChange
      ? this.BuildFirstChangeData(caseFile, trackingTable, trackingHeader, userId)
      : this.BuildTableChangeData(lastChange!, previousTracking, caseFile, trackingTable, trackingHeader, userId);

    const change = this.subWorkflowTableChangeRepository.create(changeData);
    await this.subWorkflowTableChangeRepository.save(change);
  }

  private BuildFirstChangeData(
    caseFile: CaseFile,
    trackingTable: SubWorkflowTable,
    trackingHeader: SubWorkflowHeader,
    userId?: number,
  ) {
    return {
      caseFile,
      toTrackingTable: trackingTable,
      toTrackingHeader: trackingHeader || undefined,
      toTableName: trackingTable.tableName,
      changedByUser: userId ? { id: userId } as any : undefined,
    };
  }

  private BuildTableChangeData(
    lastChange: SubWorkflowTableChange,
    previousTracking: SubWorkflowTrackingCaseFile | null,
    caseFile: CaseFile,
    trackingTable: SubWorkflowTable,
    trackingHeader: SubWorkflowHeader,
    userId?: number,
  ) {
    return {
      caseFile,
      fromTrackingTable: lastChange.toTrackingTable || undefined,
      toTrackingTable: trackingTable,
      fromTrackingHeader: lastChange.toTrackingHeader || undefined,
      toTrackingHeader: trackingHeader || undefined,
      fromTableName: lastChange.toTableName || undefined,
      toTableName: trackingTable.tableName,
      fromHeaderName: previousTracking?.trackingHeader?.headerName || undefined,
      changedByUser: userId ? { id: userId } as any : undefined,
    };
  }

  async CreateTableChange(dto: CreateSubWorkflowTableChangeDto, userId?: number): Promise<SubWorkflowTableChange> {
    const { caseFile, toTrackingTable, fromTrackingTable, fromTrackingHeader, toTrackingHeader } =
      await this.ValidateTableChangeEntities(dto);

    
    await this.subWorkflowTableChangeRepository.update(
      { caseFile: { id: dto.caseFileId }, isActive: true },
      { isActive: false }
    );

    const lastChange = await this.subWorkflowTableChangeRepository.findOne({
      where: { caseFile: { id: dto.caseFileId } },
      order: { createdAt: 'DESC' },
      relations: ['toTrackingTable', 'toTrackingHeader'],
    });

    const previousTracking = lastChange?.toTrackingTable
      ? await this.subWorkflowTrackingCaseFileRepository.findOne({
          where: {
            caseFile: { id: dto.caseFileId },
            trackingTable: { id: lastChange.toTrackingTable.id },
          },
          relations: ['trackingTable', 'trackingHeader'],
        })
      : null;

 
    let trackingHeaderName: string | undefined = dto.fromHeaderName;
    if (!fromTrackingTable && !trackingHeaderName && dto.fromTrackingHeaderId) {
      const trackingHeader = await this.trackingHeaderRepository.findOne({
        where: { id: dto.fromTrackingHeaderId },
      });
      if (trackingHeader) {
        trackingHeaderName = trackingHeader.headerName;
      }
    }

    if (dto.toTrackingHeaderId && toTrackingHeader) {
      await this.UpdateOrCreateStatusForTableChange(
        dto,
        caseFile,
        toTrackingTable,
        toTrackingHeader,
        previousTracking,
        userId,
      );
    }

    if (trackingHeaderName && !dto.fromHeaderName) {
      dto.fromHeaderName = trackingHeaderName;
    }

    const change = this.BuildTableChangeFromDto(
      dto,
      caseFile,
      fromTrackingTable,
      toTrackingTable,
      fromTrackingHeader,
      toTrackingHeader,
      previousTracking,
      userId,
    );

    return this.subWorkflowTableChangeRepository.save(change);
  }

  private async ValidateTableChangeEntities(dto: CreateSubWorkflowTableChangeDto) {
    const [caseFile, toTrackingTable] = await Promise.all([
      this.caseFileRepository.findOne({ where: { id: dto.caseFileId } }),
      this.subWorkflowTableRepository.findOne({ where: { id: dto.toTrackingTableId } }),
    ]);

    if (!caseFile) {
      throw new NotFoundException(`Expediente con ID ${dto.caseFileId} no encontrado`);
    }
    if (!toTrackingTable) {
      throw new NotFoundException(`Tabla de destino con ID ${dto.toTrackingTableId} no encontrada`);
    }

    const [fromTrackingTable, fromTrackingHeader, toTrackingHeader] = await Promise.all([
      dto.fromTrackingTableId
        ? this.subWorkflowTableRepository.findOne({ where: { id: dto.fromTrackingTableId } })
        : Promise.resolve(undefined),
      dto.fromTrackingHeaderId
        ? this.subWorkflowHeaderRepository.findOne({ where: { id: dto.fromTrackingHeaderId } })
        : Promise.resolve(undefined),
      dto.toTrackingHeaderId
        ? this.subWorkflowHeaderRepository.findOne({ where: { id: dto.toTrackingHeaderId } })
        : Promise.resolve(undefined),
    ]);

    if (dto.fromTrackingTableId && !fromTrackingTable) {
      throw new NotFoundException(`Tabla de origen con ID ${dto.fromTrackingTableId} no encontrada`);
    }
    if (dto.fromTrackingHeaderId && !fromTrackingHeader) {
      throw new NotFoundException(`Header de origen con ID ${dto.fromTrackingHeaderId} no encontrado`);
    }
    if (dto.toTrackingHeaderId && !toTrackingHeader) {
      throw new NotFoundException(`Header de destino con ID ${dto.toTrackingHeaderId} no encontrado`);
    }

    return { caseFile, toTrackingTable, fromTrackingTable, fromTrackingHeader, toTrackingHeader };
  }

  private async UpdateOrCreateStatusForTableChange(
    dto: CreateSubWorkflowTableChangeDto,
    caseFile: CaseFile,
    toTrackingTable: SubWorkflowTable,
    toTrackingHeader: SubWorkflowHeader,
    previousTracking: SubWorkflowTrackingCaseFile | null,
    userId?: number,
  ): Promise<void> {
    const trackingDate = previousTracking?.trackingDate || new Date();

    const existingTracking = await this.subWorkflowTrackingCaseFileRepository.findOne({
      where: {
        caseFile: { id: dto.caseFileId },
        trackingTable: { id: dto.toTrackingTableId },
        trackingHeader: { id: dto.toTrackingHeaderId },
      },
      relations: ['caseFile', 'trackingTable', 'trackingHeader'],
    });

    if (existingTracking) {
      if (trackingDate) {
        existingTracking.trackingDate = trackingDate instanceof Date ? trackingDate : new Date(trackingDate);
      }
      existingTracking.updatedByUser = userId ? { id: userId } as any : undefined;
      existingTracking.valueType = SubWorkflowValueType.DATE;
      existingTracking.valueText = null;
      await this.subWorkflowTrackingCaseFileRepository.save(existingTracking);
    } else {
      const newTracking = this.subWorkflowTrackingCaseFileRepository.create({
        caseFile,
        trackingTable: toTrackingTable,
        trackingHeader: toTrackingHeader,
        trackingDate: trackingDate instanceof Date ? trackingDate : new Date(trackingDate),
        updatedByUser: userId ? { id: userId } as any : undefined,
        valueType: SubWorkflowValueType.DATE,
        valueText: null,
      });
      await this.subWorkflowTrackingCaseFileRepository.save(newTracking);
    }
  }

  private BuildTableChangeFromDto(
    dto: CreateSubWorkflowTableChangeDto,
    caseFile: CaseFile,
    fromTrackingTable: SubWorkflowTable | undefined,
    toTrackingTable: SubWorkflowTable,
    fromTrackingHeader: SubWorkflowHeader | undefined,
    toTrackingHeader: SubWorkflowHeader | undefined,
    previousTracking: SubWorkflowTrackingCaseFile | null,
    userId?: number,
  ): SubWorkflowTableChange {
    // Si no hay fromTrackingTable, el origen es "Seguimiento de expedientes" (tracking normal)
    const fromTableName = dto.fromTableName || 
      (fromTrackingTable ? fromTrackingTable.tableName : 'Seguimiento de expedientes');
    
    return this.subWorkflowTableChangeRepository.create({
      caseFile,
      fromTrackingTable,
      toTrackingTable,
      fromTrackingHeader,
      toTrackingHeader,
      fromTableName,
      toTableName: dto.toTableName || toTrackingTable.tableName,
      fromHeaderName: dto.fromHeaderName || previousTracking?.trackingHeader?.headerName,
      comments: dto.comments,
      changedByUser: userId ? { id: userId } as any : undefined,
      isActive: true, // El nuevo movimiento siempre está activo
    });
  }

  async GetTableChanges(caseFileId: number, trackingTableId?: number, includeInactive: boolean = false): Promise<SubWorkflowTableChange[]> {
    const queryBuilder = this.subWorkflowTableChangeRepository
      .createQueryBuilder('change')
      .leftJoinAndSelect('change.caseFile', 'caseFile')
      .leftJoinAndSelect('change.fromTrackingTable', 'fromTrackingTable')
      .leftJoinAndSelect('change.toTrackingTable', 'toTrackingTable')
      .leftJoinAndSelect('change.fromTrackingHeader', 'fromTrackingHeader')
      .leftJoinAndSelect('change.toTrackingHeader', 'toTrackingHeader')
      .leftJoinAndSelect('change.changedByUser', 'changedByUser')
      .where('change.caseFileId = :caseFileId', { caseFileId })
      .orderBy('change.createdAt', 'DESC');

    // Por defecto, solo mostrar activos. Si includeInactive es true, mostrar todos (para historial)
    if (!includeInactive) {
      queryBuilder.andWhere('change.isActive = :isActive', { isActive: true });
    }

    if (trackingTableId) {
      queryBuilder.andWhere(
        '(change.fromTrackingTableId = :trackingTableId OR change.toTrackingTableId = :trackingTableId)',
        { trackingTableId }
      );
    }

    return await queryBuilder.getMany();
  }

  /**
   * Inicializa el campo isActive para movimientos existentes.
   * Marca solo el último movimiento de cada expediente como activo.
   * Este método debe ejecutarse una vez después de agregar el campo isActive.
   */
  async InitializeActiveFlags(): Promise<void> {
    this.logger.log('Inicializando banderas isActive para movimientos existentes...');
    
    // Obtener todos los expedientes que tienen movimientos
    const allChanges = await this.subWorkflowTableChangeRepository
      .createQueryBuilder('change')
      .select('change.caseFileId', 'caseFileId')
      .addSelect('MAX(change.createdAt)', 'maxCreatedAt')
      .groupBy('change.caseFileId')
      .getRawMany();

    let updated = 0;
    for (const row of allChanges) {
      const caseFileId = row.caseFileId;
      
      // Desactivar todos los movimientos del expediente
      await this.subWorkflowTableChangeRepository.update(
        { caseFile: { id: caseFileId } },
        { isActive: false }
      );
      
      // Activar solo el último movimiento
      const lastChange = await this.subWorkflowTableChangeRepository.findOne({
        where: { caseFile: { id: caseFileId } },
        order: { createdAt: 'DESC' },
      });
      
      if (lastChange) {
        await this.subWorkflowTableChangeRepository.update(
          { id: lastChange.id },
          { isActive: true }
        );
        updated++;
      }
    }
    
    this.logger.log(`Inicialización completada. ${updated} expedientes actualizados.`);
  }

  private FormatDateToDisplay(date?: Date | string | null): string | null {
    if (!date) {
      return null;
    }

    const parsed = date instanceof Date ? date : new Date(date);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }

    const day = parsed.getUTCDate().toString().padStart(2, '0');
    const month = (parsed.getUTCMonth() + 1).toString().padStart(2, '0');
    const year = parsed.getUTCFullYear().toString();
    return `${day}/${month}/${year}`;
  }
}

