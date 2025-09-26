import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Task, UpdateTaskDto } from '@app/core/models/task.model';
import { ApiService } from './api.service';
import { ApiResponse } from '@app/core/models/api-response.model';

export interface TaskFilters {
  search?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  dateFilter?: 'week' | 'month' | 'last_15_days' | 'all_time';
  startDate?: string;
  endDate?: string;
  module?: string;
  clientName?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface TaskFilterResponse {
  tasks: Task[];
  total: number;
  page: number;
  limit: number;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly ApiService = inject(ApiService);
  private readonly tasksEndpoint = 'tasks';

  GetMyTasks(): Observable<Task[]> {
    return this.ApiService.Get<Task[]>(`${this.tasksEndpoint}/MyTasks`).pipe(
      map((response: ApiResponse<Task[]>) => response.data ?? [])
    );
  }

  GetMyTasksFiltered(filters: TaskFilters): Observable<TaskFilterResponse> {
    const params = this.buildFilterParams(filters);
    return this.ApiService.Get<TaskFilterResponse>(`${this.tasksEndpoint}/MyTasks/filtered`, params).pipe(
      map((response: ApiResponse<TaskFilterResponse>) => {
        if (!response.data) {
          throw new Error('No se pudieron obtener las tareas filtradas.');
        }
        return response.data;
      })
    );
  }

  private buildFilterParams(filters: TaskFilters): { [key: string]: string } {
    const params: { [key: string]: string } = {};

    if (filters.search) params['search'] = filters.search;
    if (filters.priority) params['priority'] = filters.priority;
    if (filters.status) params['status'] = filters.status;
    if (filters.dateFilter) params['dateFilter'] = filters.dateFilter;
    if (filters.startDate) params['startDate'] = filters.startDate;
    if (filters.endDate) params['endDate'] = filters.endDate;
    if (filters.module) params['module'] = filters.module;
    if (filters.clientName) params['clientName'] = filters.clientName;
    if (filters.page) params['page'] = filters.page.toString();
    if (filters.limit) params['limit'] = filters.limit.toString();
    if (filters.sortBy) params['sortBy'] = filters.sortBy;
    if (filters.sortOrder) params['sortOrder'] = filters.sortOrder;

    return params;
  }

  GetTaskById(id: number): Observable<Task> {
    return this.ApiService.Get<Task>(`${this.tasksEndpoint}/${id}`).pipe(
      map((response: ApiResponse<Task>) => {
        if (!response.data) {
          throw new Error(`La tarea con ID ${id} no se encontró en la respuesta de la API.`);
        }
        return response.data;
      })
    );
  }

  UpdateTask(id: number, taskData: UpdateTaskDto): Observable<Task> {
    return this.ApiService.Patch<Task>(`${this.tasksEndpoint}/${id}`, taskData).pipe(
      map((response: ApiResponse<Task>) => {
        if (!response.data) {
          throw new Error(`La respuesta de la API para la actualización de la tarea con ID ${id} no contiene datos.`);
        }
        return response.data;
      })
    );
  }

    UploadDocumentAndReview(taskId: number, file: File): Observable<Task> {
    const formData = new FormData();
    formData.append('file', file, file.name);

    return this.ApiService.Post<Task>(`${this.tasksEndpoint}/${taskId}/upload-and-review`, formData).pipe(
      map((response: ApiResponse<Task>) => {
        if (!response.data) {
          throw new Error('La respuesta de la API para la subida del archivo no contiene datos.');
        }
        return response.data;
      })
    );
  }
}