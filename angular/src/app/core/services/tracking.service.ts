import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export interface TrackingHeader {
  id: number;
  headerName: string;
  authorityId: number;
  subjectId: number;
}

export interface TrackingCaseFile {
  id: number;
  caseFileId: number;
  trackingHeaderId: number;
  trackingDate: Date;
  comments?: string;
  trackingHeader?: TrackingHeader;
}

export interface TrackingRecordPayload {
  caseFileId: number;
  trackingHeaderId: number;
  trackingDate: string;
  comments?: string;
  generateTask?: boolean;
  sendToPending?: boolean;
  fileIndex?: number;
}

export interface BulkTrackingRequest {
  records: TrackingRecordPayload[];
  files: File[];
}

@Injectable({
  providedIn: 'root'
})
export class TrackingService {
  private readonly apiService = inject(ApiService);

  // ==================== HEADERS ====================

  GetTrackingHeaders(authorityId: number, subjectId: number): Observable<ApiResponse<TrackingHeader[]>> {
    return this.apiService.Get<TrackingHeader[]>(
      'TrackingCaseFile/headers',
      { authorityId, subjectId }
    );
  }


  BuildHeaderMap(headers: TrackingHeader[]): Map<string, number> {
    const headerMap = new Map<string, number>();

    const legacyFieldMappings: { [key: string]: string } = {
      'promosPendientes': 'Promos pendientes',
      'admision': 'Admisión',
      'aclaracionAdmision': 'Aclaración de Admisión',
      'contestacion': 'Contestación',
      'ampliacion': 'Ampliación',
      'admisionContestacion': 'Admisión Contestación',
      'alegatos': 'Alegatos',
      'sentencia': 'Sentencia',
      'aclaracionSentencia': 'Aclaración de Sentencia',
      'voluntarios': 'Voluntarios'
    };

    headers.forEach(header => {
      const headerName = header.headerName?.trim();
      if (!headerName) {
        return;
      }

      headerMap.set(headerName, header.id);

      const normalizedKey = this.NormalizeHeaderKey(headerName);
      if (!headerMap.has(normalizedKey)) {
        headerMap.set(normalizedKey, header.id);
      }
    });

    Object.entries(legacyFieldMappings).forEach(([legacyKey, displayName]) => {
      const header = headers.find(h => h.headerName === displayName);
      if (header) {
        headerMap.set(legacyKey, header.id);
      }
    });

    return headerMap;
  }

  private NormalizeHeaderKey(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  }

  // ==================== RECORDS ====================


  GetTrackingByCaseFile(caseFileId: number): Observable<ApiResponse<TrackingCaseFile[]>> {
    return this.apiService.Get<TrackingCaseFile[]>(
      `TrackingCaseFile/case/${caseFileId}`
    );
  }


  GetTrackingForMultipleCases(caseIds: number[]): Observable<ApiResponse<TrackingCaseFile[]>[]> {
    const requests = caseIds.map(id => this.GetTrackingByCaseFile(id));
    return forkJoin(requests);
  }


  GetCaseFileHistory(caseFileId: number): Observable<ApiResponse<any>> {
    return this.apiService.Get<any>(
      `TrackingCaseFile/case/${caseFileId}/history`
    );
  }

  // ==================== GUARDADO ====================

  BulkSaveTrackingRecords(
    records: TrackingRecordPayload[],
    files: File[] = []
  ): Observable<ApiResponse<any>> {
    const formData = new FormData();
    formData.append('records', JSON.stringify(records));
    
    files.forEach((file) => {
      formData.append('files', file, file.name);
    });

    return this.apiService.Post<any>(
      'TrackingCaseFile/bulk-save',
      formData
    );
  }

  // ==================== UTILIDADES DE FORMATO ====================

  FormatDateToDisplay(date: Date | string | undefined): string {
    if (!date) return '-';
    
    const d = new Date(date);
    if (isNaN(d.getTime())) return '-';
    
    const day = d.getUTCDate().toString().padStart(2, '0');
    const month = (d.getUTCMonth() + 1).toString().padStart(2, '0');
    const year = d.getUTCFullYear().toString().slice(2);
    
    return `${day}/${month}/${year}`;
  }

  ParseDateToISO(dateStr: string): string {
    if (!dateStr || dateStr === '-') {
      const today = new Date();
      return `${today.getUTCFullYear()}-${(today.getUTCMonth() + 1).toString().padStart(2, '0')}-${today.getUTCDate().toString().padStart(2, '0')}`;
    }

    const parts = dateStr.split('/');
    if (parts.length !== 3) {
      const today = new Date();
      return `${today.getUTCFullYear()}-${(today.getUTCMonth() + 1).toString().padStart(2, '0')}-${today.getUTCDate().toString().padStart(2, '0')}`;
    }

    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    let year = parts[2];

    if (year.length === 2) {
      const currentYear = new Date().getUTCFullYear();
      const century = Math.floor(currentYear / 100) * 100;
      year = (century + parseInt(year)).toString();
    }

    return `${year}-${month}-${day}`;
  }

  ExtractFormattedDate(
    trackingMap: { [key: string]: TrackingCaseFile },
    headerName: string
  ): string {
    const record = trackingMap[headerName];
    return record ? this.FormatDateToDisplay(record.trackingDate) : '-';
  }

  BuildTrackingMap(records: TrackingCaseFile[]): { [key: string]: TrackingCaseFile } {
    const trackingMap: { [key: string]: TrackingCaseFile } = {};
    
    records.forEach(record => {
      if (record.trackingHeader) {
        trackingMap[record.trackingHeader.headerName] = record;
      }
    });

    return trackingMap;
  }

  // ==================== VALIDACIONES ====================

  IsValidDateFormat(dateStr: string): boolean {
    if (!dateStr || dateStr === '-') return true;
    
    const regex = /^\d{2}\/\d{2}\/\d{2}$/;
    if (!regex.test(dateStr)) return false;

    const parts = dateStr.split('/');
    const day = parseInt(parts[0]);
    const month = parseInt(parts[1]);
    const year = parseInt(parts[2]);

    return day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 0 && year <= 99;
  }


  ValidatePayload(payload: TrackingRecordPayload): boolean {
    return !!(
      payload.caseFileId &&
      payload.trackingHeaderId &&
      payload.trackingDate
    );
  }
}