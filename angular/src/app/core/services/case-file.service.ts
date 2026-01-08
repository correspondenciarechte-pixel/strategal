import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export interface DashboardCounts {
  totalCases: number;
  pendingTasks: number;
  overdueCases: number;
}

export interface AuthoritySummary {
  id: number;
  name: string;
  type: string;
  casesCount: number;
  pendingTasksCount: number;
  overdueCases?: number;
}

export interface SubjectSummary {
  id: number;
  name: string;
  totalCases: number;
  pendingTasksCount: number;
  overdueCases?: number;
  authorities: AuthoritySummary[];
}

export interface CaseFileClient { 
  id: number;
  name: string;
  phoneNumber: string;
  email: string;
  observations: string;
}

export interface CaseFileUser { 
  id: number;
  name: string;
  firstName?: string;
  lastName?: string;
  role?: {
    name: string;
    accessLevel: number;
  };
}

export interface CaseFileInformation {
  id: number;
  caseNumber: string;
  client: CaseFileClient | null; 
  users: CaseFileUser[];
  location: string;
  observations: string; 
  isLandlord?: boolean | null;
  room?: { id: number; roomName: string; roomNumber?: number | null } | null;
  extraInfo?: CaseFileExtraInfo | null;
}

export interface PaginatedCaseFileResponse {
  cases: CaseFileInformation[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CaseFilesParams {
  page: number;
  limit: number;
  search?: string;
  authorityId?: number;
  subjectId?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}


export interface DocumentVersion {
  id: number;
  version: number;
  createdAt: string;
  documentType?: {
    id: number;
    name: string;
  };
  uploadedBy?: {
    id: number;
    firstName: string;
    lastName: string;
  } | string;
  file: {
    id: number;
    name: string;
    url: string;
    originalFileName?: string;
  };
}

export interface CaseFileExtraInfo {
  id?: number;
  fees?: string | null;
  pendingActs?: string | null;
  identificationData?: string | null;
  challengedActs?: string | null;
  signature?: string | null;
}

export interface HistoryTask {
  id: number;
  title: string;
  assignedBy: string;
  assignedTo?: string | null;
  dueDate?: string; 
}

export interface HistoryFile {
  id: number;
  name: string;
  originalFileName?: string;
  version: number;
  url: string;
  createdAt?: string;
  uploadedBy?: string;
  documentType?: string;
}

export interface DocumentInfo {
  id: number;
  createdAt: string;
  version: number;
  file: HistoryFile;
}

export interface HistoryItem {
  task: HistoryTask | null;
  documents: DocumentInfo[];
  createdAt: string;
  displayDate?: string;
  trackingDate?: string;
  kind?: 'tracking' | 'task' | 'support' | 'subworkflow';
  trackingValue?: string | null;
  trackingValueDisplay?: string | null;
  trackingValueType?: 'DATE' | 'TEXT';
  comments?: string | null;
}

export interface CaseFileHistory {
  caseFile: {
    id: number;
    caseNumber: string;
    location: string;
    observations: string;
    currentStage: string;
    caseStatus: string;
  };
  history: HistoryItem[];
  meta?: { total: number; page: number; limit: number; totalPages: number };
}

export interface CaseFileBasic {
  id: number;
  caseNumber: string;
  client?: { id: number; name: string };
  authority?: { id: number; name: string };
}

export interface ClientCaseFileCard {
  id: number;
  caseNumber: string;
  observations?: string;
  caseStatus?: string;
  lastUpdateDate?: string;
  authority?: { id: number; name: string };
  lawyers?: { id: number; name: string; role: string; accessLevel: number }[];
}

export interface ClientDetail {
  id: number;
  name: string;
  phoneNumber?: string;
  email?: string;
  observations?: string;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CaseFileService {
  private readonly apiService = inject(ApiService);

  GetDashboardCounts(userId: number): Observable<ApiResponse<DashboardCounts>> {
    return this.apiService.Get<DashboardCounts>(`case-files/TasksAndCasesCounts/${userId}`);
  }

  GetSubjectsAndAuthoritiesSummary(userId: number): Observable<ApiResponse<SubjectSummary[]>> {
    return this.apiService.Get<SubjectSummary[]>(`case-files/SubjectsAndAuthoritiesSummary/${userId}`);
  }


GetCaseFilesPaginated(
    params: CaseFilesParams
  ): Observable<ApiResponse<PaginatedCaseFileResponse>> {
    
  const queryParams: { [param: string]: string | number } = {};

    queryParams['page'] = params.page.toString();
    queryParams['limit'] = params.limit.toString();

    if (params.search) {
      queryParams['search'] = params.search;
    }
    if (params.authorityId) {
      queryParams['authorityId'] = params.authorityId.toString();
    }
    if (params.subjectId) {
      queryParams['subjectId'] = params.subjectId.toString();
    }
    if (params.sortBy) {
      queryParams['sortBy'] = params.sortBy;
   }
    if (params.sortOrder) {
      queryParams['sortOrder'] = params.sortOrder;
    }

    return this.apiService.Get<PaginatedCaseFileResponse>(
      'case-files/GetAllCasesPaginated',
      queryParams
    );
  }

  /**
   
* Obtiene el resumen completo de materias y autoridades con estadísticas de TODOS los casos y tareas
   * @returns Observable con el resumen completo de materias, autoridades y sus estadísticas (sin filtrar por usuario)
   */
  GetSubjectsAndAuthoritiesSummaryAll(): Observable<ApiResponse<SubjectSummary[]>> {
    return this.apiService.Get<SubjectSummary[]>('case-files/SubjectsAndAuthoritiesSummaryAll');
  }
  /**
   
* Obtiene el historial completo de documentos y tareas del expediente
   * @param caseFileId ID del expediente
   * @returns Observable con el historial del expediente
   */

  GetCaseFileHistory(
    caseFileId: number,
    q?: string,
    order: 'chronological' | 'alphabetical' = 'chronological',
    page: number = 1,
    limit: number = 10
  ): Observable<ApiResponse<CaseFileHistory>> {
    const params: any = { page, limit };
    if (q && q.trim()) params.q = q.trim();
    if (order) params.order = order;
    return this.apiService.Get<CaseFileHistory>(`case-files/history/${caseFileId}`, params);
  }
 
  GetCaseFileById(caseFileId: number): Observable<ApiResponse<CaseFileBasic>> {
    return this.apiService.Get<CaseFileBasic>(`case-files/${caseFileId}`);
  }

  GetClientCaseFiles(clientId: number): Observable<ApiResponse<ClientCaseFileCard[]>> {
    return this.apiService.Get<ClientCaseFileCard[]>(`case-files/ByCllient/${clientId}`);
  }

  GetClientById(clientId: number): Observable<ApiResponse<ClientDetail>> {
    return this.apiService.Get<ClientDetail>(`clients/${clientId}`);
  }

  GetCaseFileExtraInfo(caseFileId: number): Observable<ApiResponse<CaseFileExtraInfo>> {
    return this.apiService.Get<CaseFileExtraInfo>(`case-files/${caseFileId}/extra-info`);
  }

  UpdateCaseFileExtraInfo(caseFileId: number, payload: Partial<CaseFileExtraInfo>): Observable<ApiResponse<CaseFileExtraInfo>> {
    return this.apiService.Patch<CaseFileExtraInfo>(`case-files/${caseFileId}/extra-info`, payload);
  }


  GetFileVersions(caseFileId: number, fileName: string): Observable<ApiResponse<DocumentVersion[]>> {
    const safeName = encodeURIComponent(fileName);
    return this.apiService.Get<DocumentVersion[]>(`documents/casefile/${caseFileId}/versions/${safeName}`);
  }

  GetFileVersionsById(caseFileId: number, documentId: number): Observable<ApiResponse<DocumentVersion[]>> {
    return this.apiService.Get<DocumentVersion[]>(`documents/casefile/${caseFileId}/versions/by-id/${documentId}`);
  }

  UpdateCaseNumber(caseFileId: number, caseNumber?: string | null): Observable<ApiResponse<any>> {
    const normalized = caseNumber ? caseNumber.trim() : '';
    return this.apiService.Patch<any>(`case-files/${caseFileId}/update-case-number`, {
      caseNumber: normalized || null,
    });
  }

}
