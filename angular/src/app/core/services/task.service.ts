import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Task, UpdateTaskDto, CreateTaskDto, CreateTaskFormData } from '@app/core/models/task.model';
import { ApiService } from './api.service';
import { ApiResponse } from '@app/core/models/api-response.model';

export interface TaskFilters {
  search?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  dateFilter?: 'week' | 'month' | 'last_15_days' | 'all_time';
  startDate?: string;
  endDate?: string;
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

  /**
   * Procesa las instrucciones para el backend
   * @param instrucciones - Array de instrucciones del frontend
   * @returns any[] - Array de objetos con título y descripción
   */
  ProcessInstructions(instrucciones: any[]): any[] {
    return instrucciones
      .filter(inst => inst.titulo && inst.descripcion)
      .map((inst, index) => ({
        title: inst.titulo,
        description: inst.descripcion,
        order: index + 1
      }));
  }

  /**
   * Procesa los documentos de apoyo para el backend
   * @param documentos - Array de documentos del frontend
   * @returns File[] - Array de archivos procesados
   */
  ProcessSupportDocuments(documentos: any[]): File[] {
    return documentos
      .filter(doc => doc.file && doc.file instanceof File)
      .map(doc => doc.file as File);
  }

  /**
   * Valida que los datos requeridos estén presentes
   * @param taskData - Datos de la tarea
   * @returns boolean - True si los datos son válidos
   */
  ValidateTaskData(taskData: any): boolean {
    if (!taskData.title || taskData.title.trim() === '') {
      return false;
    }
    
    if (!taskData.priorityId) {
      return false;
    }

    return true;
  }

  /**
   * Mapea FormData a CreateTaskDto
   * @param formData - Datos del formulario frontend
   * @param files - Archivos opcionales
   * @returns CreateTaskDto - DTO que coincide con el backend
   */
  MapFormDataToCreateTaskDto(formData: CreateTaskFormData, files?: File[]): CreateTaskDto {
    const createTaskDto: CreateTaskDto = {
      title: formData.title,
      description: formData.description || undefined,
      priorityId: formData.priorityId ? parseInt(formData.priorityId, 10) : undefined,
      dueDate: formData.dueDate || undefined,
      assignedToId: formData.assignedToId ? parseInt(formData.assignedToId, 10) : undefined,
      politicasProcedimientos: formData.politicasProcedimientos || undefined,
      instructions: formData.instructions || undefined,
      assignedById: formData.assignedById ? parseInt(formData.assignedById, 10) : undefined,
      documentosApoyo: files || undefined
    };

    Object.keys(createTaskDto).forEach(key => {
      if (createTaskDto[key as keyof CreateTaskDto] === undefined) {
        delete createTaskDto[key as keyof CreateTaskDto];
      }
    });

    return createTaskDto;
  }

  /**
   * Construye el objeto completo de la tarea
   * @param formValues - Valores del formulario
   * @param selectedUser - Usuario seleccionado (solo uno)
   * @param politicasProcedimientos - Políticas y procedimientos
   * @param instrucciones - Instrucciones
   * @param documentosApoyo - Documentos de apoyo
   * @param priorityId - ID de la prioridad desde el frontend
   * @param currentUserId - ID del usuario actual que asigna la tarea
   * @returns CreateTaskDto - Objeto completo de la tarea
   */
  BuildTaskData(
    formValues: any,
    selectedUser: any,
    politicasProcedimientos: any,
    instrucciones: any[],
    documentosApoyo: any[],
    priorityId: number,
    currentUserId: number
  ): CreateTaskDto {
    const processedInstructions = this.ProcessInstructions(instrucciones);
    const processedDocuments = this.ProcessSupportDocuments(documentosApoyo);

    const formData: CreateTaskFormData = {
      title: formValues.title,
      description: formValues.description || '',
      priorityId: priorityId.toString(),
      assignedToId: selectedUser?.id?.toString(),
      dueDate: formValues.dueDate ? new Date(formValues.dueDate).toISOString() : undefined,
      politicasProcedimientos: politicasProcedimientos?.content || undefined,
      instructions: processedInstructions.length > 0 ? processedInstructions : undefined,
      assignedById: currentUserId.toString()
    };

    return this.MapFormDataToCreateTaskDto(formData, processedDocuments.length > 0 ? processedDocuments : undefined);
  }

  /**
   * Crea una tarea con archivos usando FormData
   * @param caseFileId - ID del caso
   * @param taskData - Datos de la tarea
   * @returns Observable<any> - Respuesta de la creación
   */
  CreateTaskForCaseFileWithFiles(caseFileId: number, taskData: CreateTaskDto): Observable<any> {
    const formData = new FormData();
    
    formData.append('title', taskData.title);
    if (taskData.description) formData.append('description', taskData.description);
    if (taskData.priorityId) formData.append('priorityId', taskData.priorityId.toString());
    if (taskData.dueDate) formData.append('dueDate', taskData.dueDate);
    if (taskData.assignedToId) formData.append('assignedToId', taskData.assignedToId.toString());
    if (taskData.politicasProcedimientos) formData.append('politicasProcedimientos', taskData.politicasProcedimientos);
    if (taskData.instructions && taskData.instructions.length > 0) {
      taskData.instructions.forEach((instruction, index) => {
        formData.append(`instructions[${index}][title]`, instruction.title);
        formData.append(`instructions[${index}][description]`, instruction.description);
        formData.append(`instructions[${index}][order]`, instruction.order.toString());
      });
    }
    if (taskData.assignedById) formData.append('assignedById', taskData.assignedById.toString());
    
    if (taskData.documentosApoyo && taskData.documentosApoyo.length > 0) {
      taskData.documentosApoyo.forEach((file, index) => {
        formData.append(`documentosApoyo`, file);
      });
    }
    
    return this.ApiService.Post<any>(`${this.tasksEndpoint}/case-file/${caseFileId}`, formData).pipe(
      map((response: ApiResponse<any>) => {
        if (!response.data) {
          throw new Error('La respuesta de la API para la creación de la tarea no contiene datos.');
        }
        return response.data;
      })
    );
  }
}