import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export type SubWorkflowHeaderValueMode = 'DATE' | 'TEXT' | 'BOTH';

export interface SubWorkflowHeader {
  id: number;
  headerName: string;
  displayOrder: number;
  color?: string | null;
  valueMode?: SubWorkflowHeaderValueMode;
}

export type SubWorkflowValueType = 'DATE' | 'TEXT';

export interface SubWorkflowCellEntry {
  id?: number;
  valueType: SubWorkflowValueType;
  valueText?: string | null;
  rawDate?: string | null;
  displayValue: string;
  createdAt?: string | null;
}

export interface SubWorkflowRow {
  caseFileId: number;
  expediente?: string;
  nombreCliente?: string;
  clientId?: number;
  isOverdue?: boolean;
  room?: { id: number; roomName: string; roomNumber?: number | null } | null;
  values: Record<string, SubWorkflowCellEntry[]>;
}

export interface SubWorkflowTableSummary {
  id: number;
  tableName: string;
  description?: string;
  authorityId?: number | null;
  subjectId?: number | null;
  authority?: { id: number; name: string } | null;
  subject?: { id: number; name: string } | null;
}

export interface SubWorkflowTableDetail {
  tableId: number;
  tableName: string;
  description?: string;
  totalResults: number;
  page: number;
  limit: number;
  totalPages: number;
  headers: SubWorkflowHeader[];
  rows: SubWorkflowRow[];
}

export interface FetchTableParams {
  search?: string;
  page?: number;
  limit?: number;
  authorityId?: number;
  subjectId?: number;
  isDirectAppeal?: boolean;
  roomId?: number;
  isOverdue?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class SubWorkflowService {
  private readonly apiService = inject(ApiService);

  GetTables(params?: { authorityId?: number; subjectId?: number }): Observable<ApiResponse<SubWorkflowTableSummary[]>> {
    const queryParams: Record<string, any> = {};
    if (params?.authorityId) {
      queryParams['authorityId'] = params.authorityId;
    }
    if (params?.subjectId) {
      queryParams['subjectId'] = params.subjectId;
    }
    return this.apiService.Get<SubWorkflowTableSummary[]>('SubWorkflowTables', queryParams);
  }

  GetTableData(
    tableId: number,
    params?: FetchTableParams,
  ): Observable<ApiResponse<SubWorkflowTableDetail>> {
    const queryParams: Record<string, any> = {
      tableId,
      ...(params?.search ? { search: params.search } : {}),
      ...(params?.page ? { page: params.page } : {}),
      ...(params?.limit ? { limit: params.limit } : {}),
      ...(params?.authorityId ? { authorityId: params.authorityId } : {}),
      ...(params?.subjectId ? { subjectId: params.subjectId } : {}),
      ...(params?.isDirectAppeal !== undefined ? { isDirectAppeal: params.isDirectAppeal } : {}),
      ...(params?.roomId ? { roomId: params.roomId } : {}),
      ...(params?.isOverdue !== undefined ? { isOverdue: params.isOverdue } : {}),
    };

    return this.apiService.Get<SubWorkflowTableDetail>('sub-workflow-tracking-case-file', queryParams);
  }

  CreateOrUpdateStatus(data: {
    caseFileId: number;
    trackingTableId: number;
    trackingHeaderId: number;
    trackingDate?: Date | string;
    valueType: SubWorkflowValueType;
    valueText?: string;
    trackingRecordId?: number;
    comments?: string;
  }, file?: File): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('caseFileId', data.caseFileId.toString());
    formData.append('trackingTableId', data.trackingTableId.toString());
    formData.append('trackingHeaderId', data.trackingHeaderId.toString());
    formData.append('valueType', data.valueType);
    if (data.valueType === 'DATE' && data.trackingDate) {
      const dateValue = data.trackingDate instanceof Date 
        ? data.trackingDate.toISOString() 
        : data.trackingDate;
      formData.append('trackingDate', dateValue);
    }
    if (data.valueType === 'TEXT' && data.valueText) {
      formData.append('valueText', data.valueText);
    }
    if (data.comments) {
      formData.append('comments', data.comments);
    }
    if (data.trackingRecordId) {
      formData.append('trackingRecordId', data.trackingRecordId.toString());
    }
    if (file) {
      formData.append('file', file);
    }
    return this.apiService.Post<any>('sub-workflow-tracking-case-file/status', formData);
  }

  CreateTableChange(data: {
    caseFileId: number;
    toTrackingTableId: number;
    fromTrackingTableId?: number;
    fromTrackingHeaderId?: number;
    toTrackingHeaderId?: number;
    fromTableName?: string;
    toTableName: string;
    fromHeaderName?: string;
    comments?: string;
  }): Observable<ApiResponse<any>> {
    return this.apiService.Post<any>('sub-workflow-tracking-case-file/table-change', data);
  }
}

