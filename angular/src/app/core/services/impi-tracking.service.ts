import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export interface ImpiTrackingHeader {
  id: number;
  headerName: string;
  displayOrder: number;
  color?: string | null;
}

export interface ImpiTrackingRow {
  caseFileId: number;
  values: Record<string, string | null>;
}

export interface ImpiTrackingTableSummary {
  id: number;
  tableName: string;
  description?: string;
}

export interface ImpiTrackingTableDetail {
  tableId: number;
  tableName: string;
  description?: string;
  totalResults: number;
  page: number;
  limit: number;
  totalPages: number;
  headers: ImpiTrackingHeader[];
  rows: ImpiTrackingRow[];
}

export interface FetchTableParams {
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ImpiTrackingService {
  private readonly apiService = inject(ApiService);

  GetTables(): Observable<ApiResponse<ImpiTrackingTableSummary[]>> {
    return this.apiService.Get<ImpiTrackingTableSummary[]>('impi-tracking-tables');
  }

  GetTableData(
    tableId: number,
    params?: FetchTableParams,
  ): Observable<ApiResponse<ImpiTrackingTableDetail>> {
    const queryParams = {
      tableId,
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.limit ? { limit: params.limit } : {}),
    };

    return this.apiService.Get<ImpiTrackingTableDetail>('impi-tracking-case-file', queryParams);
  }
}


