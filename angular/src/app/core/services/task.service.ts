import { Injectable, inject } from '@angular/core';
import { Observable, Subject, map, tap } from 'rxjs';
import { Task, UpdateTaskDto, CreateTaskDto, CreateTaskFormData } from '@app/core/models/task.model';
import { ApiService } from './api.service';
import { ApiResponse } from '@app/core/models/api-response.model';
import { environment } from '@environments/environment';
import { decodeFileName } from '@app/core/utils/encoding.utils';

export interface TaskFilters {
  search?: string;
  priority?: 'Baja' | 'Media' | 'Alta' | 'Urgente';
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  dateFilter?: 'week' | 'month' | 'last_15_days' | 'all_time';
  startDate?: string;
  endDate?: string;
  clientName?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  excludeCompleted?: boolean;
}

export interface TaskFilterResponse {
  tasks: Task[];
  total: number;
  page: number;
  limit: number;
}

export interface EvaluateTaskPayload {
  statusTaskId: number;
  comments?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly ApiService = inject(ApiService);
  private readonly tasksEndpoint = 'tasks';
  private tasksUpdated = new Subject<void>();

  GetTasksUpdatedListener(): Observable<void> {
    return this.tasksUpdated.asObservable();
  }

  EvaluateTask(taskId: number, payload: EvaluateTaskPayload, files?: File[]): Observable<Task> {
    const formData = new FormData();
    formData.append('statusTaskId', payload.statusTaskId.toString());
    if (payload.comments) {
      formData.append('comments', payload.comments);
    }

    if (files && files.length > 0) {
      for (const file of files) {
        formData.append('files', file, file.name);
      }
    }

    return this.ApiService.Patch<Task>(`${this.tasksEndpoint}/${taskId}/evaluate`, formData).pipe(
      map((response: ApiResponse<Task>) => {
        if (!response.data) {
          throw new Error(`La respuesta de la API para la evaluación de la tarea con ID ${taskId} no contiene datos.`);
        }
        return response.data;
      }),
      tap(() => {
        this.tasksUpdated.next();
      })
    );
  }

  GetMyTasks(): Observable<Task[]> {
    return this.GetMyTasksFiltered({
      excludeCompleted: true,
      limit: 10,
      sortBy: 'priority',
      sortOrder: 'DESC'
    }).pipe(
      map(response => response.tasks)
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
    if (filters.excludeCompleted !== undefined) params['excludeCompleted'] = String(filters.excludeCompleted);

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

    return this.ApiService.Post<Task>(`${this.tasksEndpoint}/${taskId}/UploadAndReview`, formData).pipe(
      map((response: ApiResponse<Task>) => {
        if (!response.data) {
          throw new Error('La respuesta de la API para la subida del archivo no contiene datos.');
        }
        return response.data;
      })
    );
  }

  UploadSupportDocument(taskId: number, file: File, observation: string): Observable<Task> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    if (observation) {
      formData.append('observation', observation);
    }

    return this.ApiService.Post<Task>(`${this.tasksEndpoint}/${taskId}/UploadSupportDocument`, formData).pipe(
      map((response: ApiResponse<Task>) => {
        if (!response.data) {
          throw new Error('La respuesta de la API para la subida del documento de apoyo no contiene datos.');
        }
        return response.data;
      })
    );
  }

  ProcessInstructions(instrucciones: any[]): any[] {
    return instrucciones
      .filter(inst => inst.titulo && inst.titulo.trim() !== '')
      .map((inst, index) => ({
        title: inst.titulo,
        description: inst.descripcion,
        order: index + 1
      }));
  }

  ProcessSupportDocuments(documentos: any[]): File[] {
    return documentos
      .filter(doc => doc.file && doc.file instanceof File)
      .map(doc => doc.file as File);
  }

  ProcessSupportDocumentsWithObservations(documentos: any[]): { file: File, observations: string }[] {
    return documentos
      .filter(doc => doc.file && doc.file instanceof File)
      .map(doc => {
        const file = doc.file as File;
        // Prioridad: 1. Label editado, 2. Observaciones previas, 3. Nombre del archivo
        const observations = (doc.label && doc.label.trim()) || 
                           (doc.observations && doc.observations.trim()) || 
                           file.name || '';
        
        return {
          file,
          observations: observations
        };
      });
  }

  /**
   * Descarga un archivo desde una URL y lo convierte en File
   * @param url URL del archivo
   * @param fileName Nombre del archivo
   * @returns Promise<File> Archivo descargado
   */
  async DownloadFileFromUrl(url: string, fileName: string): Promise<File> {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Error al descargar archivo: ${response.statusText}`);
      }

      const blob = await response.blob();
      const decodedFileName = decodeFileName(fileName);
      return new File([blob], decodedFileName, { type: blob.type });
    } catch (error) {
      console.error('Error descargando archivo:', error);
      throw error;
    }
  }

  /**
   * Procesa documentos de plantilla descargando archivos desde URLs
   * @param documentos Array de documentos de plantilla
   * @param templateId ID de la plantilla (necesario para construir URL correcta)
   * @returns Promise<File[]> Array de archivos descargados
   */
  async ProcessTemplateDocuments(documentos: any[], templateId: number): Promise<File[]> {
    const files: File[] = [];
    const failedDownloads: string[] = [];

    for (const doc of documentos) {
      if (doc.file && doc.file instanceof File) {
        if (doc.file.name && (doc.file.name.includes('Ã') || doc.file.name.includes('Â'))) {
          const decodedName = decodeFileName(doc.file.name);
          const correctedFile = new File([doc.file], decodedName, { type: doc.file.type });
          files.push(correctedFile);
        } else {
          files.push(doc.file);
        }
        continue;
      }

      if (doc.fileName) {
        try {
          const decodedFileName = decodeFileName(doc.fileName);
          const fileName = decodedFileName.includes('.') ? decodedFileName : `${decodedFileName}.pdf`;
          const downloadUrl = `${environment.apiUrl}/task-templates/template/${templateId}/document/${encodeURIComponent(doc.fileName)}`;

          const downloadedFile = await this.DownloadFileFromUrl(downloadUrl, fileName);
          files.push(downloadedFile);
        } catch (error) {
          failedDownloads.push(doc.fileName);
        }
      }
    }

    if (failedDownloads.length > 0) throw new Error(`No se pudieron descargar los siguientes archivos: ${failedDownloads.join(', ')}`);

    return files;
  }


  ValidateTaskData(taskData: any): boolean {
    if (!taskData.title || taskData.title.trim() === '') {
      return false;
    }

    if (!taskData.priorityId) {
      return false;
    }

    return true;
  }

  MapFormDataToCreateTaskDto(formData: CreateTaskFormData, files?: File[]): CreateTaskDto {
    const createTaskDto: CreateTaskDto = {
      title: formData.title,
      description: formData.description || undefined,
      priorityId: formData.priorityId ? parseInt(formData.priorityId, 10) : undefined,
      dueDate: formData.dueDate || undefined,
      assignedToId: formData.assignedToId ? parseInt(formData.assignedToId, 10) : undefined,
      politicasProcedimientos: formData.politicasProcedimientos || undefined,
      politicaFile: formData.politicaFile || undefined,
      instructions: formData.instructions || undefined,
      assignedById: formData.assignedById ? parseInt(formData.assignedById, 10) : undefined,
      templateId: formData.templateId ? parseInt(formData.templateId, 10) : undefined,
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
   * Construye datos de tarea, descargando archivos de plantilla si es necesario
   * @param formValues Valores del formulario
   * @param selectedUser Usuario seleccionado
   * @param politicasProcedimientos Políticas y procedimientos
   * @param instrucciones Instrucciones
   * @param documentosApoyo Documentos de apoyo (pueden ser de plantilla)
   * @param priorityId ID de prioridad
   * @param currentUserId ID del usuario actual
   * @param templateId ID de la plantilla (opcional, solo para documentos de plantilla)
   * @returns Promise<CreateTaskDto> Datos de tarea con archivos procesados
   */
  async BuildTaskData(
    formValues: any,
    selectedUser: any,
    politicasProcedimientos: any,
    instrucciones: any[],
    documentosApoyo: any[],
    priorityId: number,
    currentUserId: number,
    templateId?: number
  ): Promise<{ taskData: CreateTaskDto, documentosApoyoWithObservations?: { file: File, observations: string }[] }> {
    const processedInstructions = this.ProcessInstructions(instrucciones);

    const processedDocuments = templateId
      ? await this.ProcessTemplateDocuments(documentosApoyo, templateId)
      : this.ProcessSupportDocuments(documentosApoyo);

    const documentosApoyoWithObservations = templateId
      ? processedDocuments.map((file, index) => {
        const originalDoc = documentosApoyo[index];

        const observations = originalDoc?.label || originalDoc?.fileName || '';

        return {
          file,
          observations: observations
        };
      })
      : this.ProcessSupportDocumentsWithObservations(documentosApoyo);

    const formData: CreateTaskFormData = {
      title: formValues.title,
      description: formValues.description || '',
      priorityId: priorityId.toString(),
      assignedToId: selectedUser?.id?.toString(),
      dueDate: formValues.dueDate ? new Date(formValues.dueDate).toISOString() : undefined,
      politicasProcedimientos: politicasProcedimientos?.content || undefined,
      politicaFile: politicasProcedimientos?.file || undefined,
      instructions: processedInstructions.length > 0 ? processedInstructions : undefined,
      assignedById: currentUserId.toString(),
      templateId: templateId?.toString()
    };

    return {
      taskData: this.MapFormDataToCreateTaskDto(formData, processedDocuments.length > 0 ? processedDocuments : undefined),
      documentosApoyoWithObservations
    };
  }



  CreateTaskForCaseFileWithFiles(caseFileId: number, taskData: CreateTaskDto, documentosApoyoWithObservations?: { file: File, observations: string }[]): Observable<any> {
    const formData = new FormData();

    formData.append('title', taskData.title);
    if (taskData.description) formData.append('description', taskData.description);
    if (taskData.priorityId) formData.append('priorityId', taskData.priorityId.toString());
    if (taskData.dueDate) formData.append('dueDate', taskData.dueDate);
    if (taskData.assignedToId) formData.append('assignedToId', taskData.assignedToId.toString());
    if (taskData.politicasProcedimientos) formData.append('politicasProcedimientos', taskData.politicasProcedimientos);
    if (taskData.politicaFile) formData.append('politicaFile', taskData.politicaFile, taskData.politicaFile.name);
    if (taskData.instructions && taskData.instructions.length > 0) {
      taskData.instructions.forEach((instruction, index) => {
        formData.append(`instructions[${index}][title]`, instruction.title);
        formData.append(`instructions[${index}][description]`, instruction.description);
        formData.append(`instructions[${index}][order]`, instruction.order.toString());
      });
    }
    if (taskData.assignedById) formData.append('assignedById', taskData.assignedById.toString());
    if (taskData.templateId) formData.append('templateId', taskData.templateId.toString());

    if (documentosApoyoWithObservations && documentosApoyoWithObservations.length > 0) {
      documentosApoyoWithObservations.forEach((doc) => {
        formData.append(`documentosApoyo`, doc.file);
        // Enviamos cada observación con el mismo nombre de campo
        // NestJS lo recolectará como un array en el DTO
        formData.append('documentosApoyoObservations', doc.observations || '');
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