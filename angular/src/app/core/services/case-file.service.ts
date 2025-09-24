// ✅ Jarabesoft Standard: Professional Case File Service
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

export interface DashboardCounts {
  totalCases: number;
  pendingTasks: number;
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

}
