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

export interface CaseFileClient { 
  id: number;
  name: string;
  phoneNumber: string;
  email: string;
  address: string;
}

export interface CaseFileUser { 
  id: number;
  name: string;
}

export interface CaseFileInformation {
  id: number;
  caseNumber: string;
  client: CaseFileClient; 
  users: CaseFileUser[];
  location: string;
  observations: string; 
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
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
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

}
