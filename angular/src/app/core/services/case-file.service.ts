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
   * Obtiene el resumen completo de materias y autoridades con estadísticas de TODOS los casos y tareas
   * @returns Observable con el resumen completo de materias, autoridades y sus estadísticas (sin filtrar por usuario)
   */
  GetSubjectsAndAuthoritiesSummaryAll(): Observable<ApiResponse<SubjectSummary[]>> {
    return this.apiService.Get<SubjectSummary[]>('case-files/SubjectsAndAuthoritiesSummaryAll');
  }

}
