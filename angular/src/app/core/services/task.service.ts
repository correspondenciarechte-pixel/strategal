import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Task, UpdateTaskDto } from '@app/core/models/task.model';
import { ApiService } from './api.service';
import { ApiResponse } from '@app/core/models/api-response.model';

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
}