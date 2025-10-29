// ✅ Jarabesoft Standard: Professional Case File Service
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export interface DashboardCounts {
  totalCases: number;
  pendingTasks: number;
}

export interface AuthoritySummary {
  id: number;
  name: string;
  type: string;
  casesCount: number;
  pendingTasksCount: number;
}

export interface SubjectSummary {
  id: number;
  name: string;
  totalCases: number;
  pendingTasksCount: number;
  authorities: AuthoritySummary[];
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

export interface HistoryTask {
  id: number;
  title: string;
  assignedBy: string;
  assignedTo?: string | null;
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
}

@Injectable({
  providedIn: 'root'
})
export class CaseFileService {
  private readonly apiService = inject(ApiService);

  
  /**
   * Obtiene los conteos de casos y tareas para el dashboard de un usuario específico
   * @param userId ID del usuario para obtener los conteos
   * @returns Observable con los conteos de casos y tareas pendientes
   */
  GetDashboardCounts(userId: number): Observable<ApiResponse<DashboardCounts>> {
    return this.apiService.Get<DashboardCounts>(`case-files/TasksAndCasesCounts/${userId}`);
  }

  /**
   * Obtiene el resumen de materias y autoridades con estadísticas de casos y tareas por usuario
   * @param userId ID del usuario para filtrar los datos
   * @returns Observable con el resumen de materias, autoridades y sus estadísticas filtradas por usuario
   */
  GetSubjectsAndAuthoritiesSummary(userId: number): Observable<ApiResponse<SubjectSummary[]>> {
    return this.apiService.Get<SubjectSummary[]>(`case-files/SubjectsAndAuthoritiesSummary/${userId}`);
  }

  /**
   * Obtiene el historial completo de documentos y tareas del expediente
   * @param caseFileId ID del expediente
   * @returns Observable con el historial del expediente
   */
  GetCaseFileHistory(caseFileId: number, q?: string, order: 'chronological' | 'alphabetical' = 'chronological'): Observable<ApiResponse<CaseFileHistory>> {
    const params: any = {};
    if (q && q.trim()) params.q = q.trim();
    if (order) params.order = order;
    return this.apiService.Get<CaseFileHistory>(`case-files/history/${caseFileId}`, params);
  }

  /**
   * Obtiene todas las versiones de un archivo específico
   * @param caseFileId ID del expediente
   * @param fileName Nombre del archivo
   * @returns Observable con las versiones del archivo
   */
  GetFileVersions(caseFileId: number, fileName: string): Observable<ApiResponse<DocumentVersion[]>> {
    return this.apiService.Get<DocumentVersion[]>(`documents/casefile/${caseFileId}/versions/${fileName}`);
  }

}
