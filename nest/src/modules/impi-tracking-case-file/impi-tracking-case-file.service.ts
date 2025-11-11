import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ImpiTrackingCaseFile } from './entities/impi-tracking-case-file.entity';
import { ImpiTrackingTable } from '../impi-tracking-tables/entities/impi-tracking-table.entity';
import { ImpiTrackingHeader } from '../impi-tracking-tables/entities/impi-tracking-header.entity';

interface FetchTableDataParams {
  tableId?: number;
  tableName?: string;
  search?: string;
  page?: number;
  limit?: number;
}

interface ImpiTrackingTableData {
  tableId: number;
  tableName: string;
  description?: string;
  headers: ImpiTrackingHeader[];
  rows: Array<{
    caseFileId: number;
    values: Record<string, string | null>;
  }>;
  totalResults: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class ImpiTrackingCaseFileService {
  constructor(
    @InjectRepository(ImpiTrackingCaseFile)
    private readonly impiTrackingCaseFileRepository: Repository<ImpiTrackingCaseFile>,
    @InjectRepository(ImpiTrackingTable)
    private readonly impiTrackingTableRepository: Repository<ImpiTrackingTable>,
  ) {}

  async FetchTableData(params: FetchTableDataParams): Promise<ImpiTrackingTableData> {
    const { tableId, tableName, search, page, limit } = params;

    let table: ImpiTrackingTable | null = null;

    if (tableId) {
      table = await this.impiTrackingTableRepository.findOne({
        where: { id: tableId },
        relations: ['headers'],
      });
    } else if (tableName) {
      table = await this.impiTrackingTableRepository.findOne({
        where: { tableName },
        relations: ['headers'],
      });
    }

    if (!table) {
      throw new BadRequestException('Tabla IMPI no encontrada');
    }

    const headers = (table.headers ?? []).sort((a, b) => a.displayOrder - b.displayOrder);
    const headerIds = headers.map(header => header.id);

    const pageNumber = Number.isFinite(Number(page)) && Number(page) > 0 ? Math.floor(Number(page)) : 1;
    const limitCandidate = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.floor(Number(limit)) : 10;
    const limitNumber = Math.min(limitCandidate, 100);
    const normalizedSearch = search?.trim().toLowerCase() ?? '';

    if (headerIds.length === 0) {
      return {
        tableId: table.id,
        tableName: table.tableName,
        description: table.description,
        headers,
        rows: [],
        totalResults: 0,
        page: 1,
        limit: limitNumber,
        totalPages: 0,
      };
    }

    const baseQuery = this.impiTrackingCaseFileRepository
      .createQueryBuilder('caseFile')
      .leftJoin('caseFile.impiStatuses', 'statuses')
      .where('caseFile.trackingHeaderId IN (:...headerIds)', { headerIds });

    if (normalizedSearch.length > 0) {
      baseQuery.andWhere(
        '(LOWER(statuses.headerName) LIKE :search OR LOWER(COALESCE(caseFile.comments, :empty)) LIKE :search)',
        {
          search: `%${normalizedSearch}%`,
          empty: '',
        },
      );
    }

    const distinctBase = baseQuery.clone().select('caseFile.id', 'caseFileId').distinct(true);
    const [countQuery, countParams] = distinctBase.getQueryAndParameters();
    const countResult = await this.impiTrackingCaseFileRepository.query(
      `SELECT COUNT(*) AS count FROM (${countQuery}) AS distinct_case_files`,
      countParams,
    );
    const totalResults = Number(countResult?.[0]?.count ?? 0);
    const totalPages = totalResults === 0 ? 0 : Math.ceil(totalResults / limitNumber);
    const safePage = totalPages === 0 ? 1 : Math.min(pageNumber, totalPages);
    const skip = (safePage - 1) * limitNumber;

    const rawIds = await distinctBase
      .clone()
      .orderBy('caseFile.id', 'DESC')
      .skip(skip)
      .take(limitNumber)
      .getRawMany();

    const caseFileIds = rawIds
      .map(raw => Number(raw.caseFileId ?? raw.caseFile_id ?? raw.casefileid))
      .filter(id => Number.isFinite(id));

    let trackingRecords: ImpiTrackingCaseFile[] = [];
    if (caseFileIds.length > 0) {
      const recordsQuery = this.impiTrackingCaseFileRepository
        .createQueryBuilder('caseFile')
        .leftJoinAndSelect('caseFile.trackingHeader', 'trackingHeader')
        .leftJoinAndSelect('caseFile.impiStatuses', 'statuses')
        .leftJoinAndSelect('statuses.trackingHeader', 'statusHeader')
        .where('caseFile.trackingHeaderId IN (:...headerIds)', { headerIds })
        .andWhere('caseFile.id IN (:...caseFileIds)', { caseFileIds });

      if (normalizedSearch.length > 0) {
        recordsQuery.andWhere(
          '(LOWER(statuses.headerName) LIKE :search OR LOWER(COALESCE(caseFile.comments, :empty)) LIKE :search)',
          {
            search: `%${normalizedSearch}%`,
            empty: '',
          },
        );
      }

      trackingRecords = await recordsQuery.getMany();
    }

    const rowsMap = new Map<number, Record<string, string | null>>();

    trackingRecords.forEach(record => {
      const caseFileId = record.id;
      const headerName = record.trackingHeader?.headerName;

      if (!headerName) {
        return;
      }

      if (!rowsMap.has(caseFileId)) {
        rowsMap.set(caseFileId, {});
      }

      const values = rowsMap.get(caseFileId)!;
      values[headerName] = record.comments ?? null;
    });

    const rows = caseFileIds.map(caseFileId => ({
      caseFileId,
      values: rowsMap.get(caseFileId) ?? {},
    }));

    return {
      tableId: table.id,
      tableName: table.tableName,
      description: table.description,
      headers,
      rows,
      totalResults,
      page: totalPages === 0 ? 1 : safePage,
      limit: limitNumber,
      totalPages,
    };
  }
}

