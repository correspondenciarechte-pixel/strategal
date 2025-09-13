import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay, map } from 'rxjs/operators';
import { Task, TaskCreateRequest, TaskUpdateRequest } from '../models/task.model';
import { ApiResponse } from '../models/api-response.model';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private readonly apiService = inject(ApiService);

  // ✅ Mock data for development - replace with real API calls
  private readonly mockTasks: Task[] = [
    {
      id: 1,
      title: 'Revisar propuesta TJAJAL-2024-001',
      description: 'Revisar propuesta TJAJAL-2024-001',
      priority: 'alta',
      status: 'pendiente',
      assignedTo: 1,
      createdBy: 1,
      dueDate: new Date('2024-01-15'),
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-12'),
      tags: ['legal', 'propuesta', 'revision'],
      category: 'Legal',
      estimatedHours: 4,
      actualHours: 0,
      caseIdentifier: 'TJAJAL',
      entity: 'BIOPAPEL',
      dueDay: 'Lunes'
    },
    {
      id: 2,
      title: 'Subir documentos expediente TF-2024-045',
      description: 'Subir documentos expediente TF-2024-045',
      priority: 'alta',
      status: 'pendiente',
      assignedTo: 1,
      createdBy: 1,
      dueDate: new Date('2024-01-15'),
      createdAt: new Date('2024-01-11'),
      updatedAt: new Date('2024-01-11'),
      tags: ['legal', 'documentos', 'expediente'],
      category: 'Legal',
      estimatedHours: 2,
      actualHours: 0,
      caseIdentifier: 'TFJA',
      entity: 'ELITE',
      dueDay: 'Lunes'
    },
    {
      id: 3,
      title: 'Seguimiento caso CD-FED-2024-089',
      description: 'Seguimiento caso CD-FED-2024-089',
      priority: 'media',
      status: 'pendiente',
      assignedTo: 1,
      createdBy: 1,
      dueDate: new Date('2024-01-15'),
      createdAt: new Date('2024-01-12'),
      updatedAt: new Date('2024-01-12'),
      tags: ['legal', 'seguimiento', 'caso'],
      category: 'Legal',
      estimatedHours: 3,
      actualHours: 0,
      caseIdentifier: 'CD JUDICIAL FEDERAL',
      entity: 'ANDRES PALACIOS',
      dueDay: 'Lunes'
    },
    // Additional tasks for calendar demonstration
    {
      id: 4,
      title: 'Revisar contrato comercial',
      description: 'Revisar contrato comercial ABC-2024-003',
      priority: 'alta',
      status: 'pendiente',
      assignedTo: 1,
      createdBy: 1,
      dueDate: new Date('2024-01-10'), // Overdue
      createdAt: new Date('2024-01-08'),
      updatedAt: new Date('2024-01-08'),
      tags: ['legal', 'contrato'],
      category: 'Legal',
      estimatedHours: 6,
      actualHours: 0,
      caseIdentifier: 'CONTRATO',
      entity: 'EMPRESA XYZ',
      dueDay: 'Miércoles'
    },
    {
      id: 5,
      title: 'Preparar audiencia',
      description: 'Preparar documentación para audiencia',
      priority: 'media',
      status: 'pendiente',
      assignedTo: 1,
      createdBy: 1,
      dueDate: new Date('2024-01-20'),
      createdAt: new Date('2024-01-14'),
      updatedAt: new Date('2024-01-14'),
      tags: ['legal', 'audiencia'],
      category: 'Legal',
      estimatedHours: 8,
      actualHours: 0,
      caseIdentifier: 'AUDIENCIA',
      entity: 'CLIENTE DEF',
      dueDay: 'Sábado'
    },
    {
      id: 6,
      title: 'Actualizar expediente',
      description: 'Actualizar expediente GHI-2024-007',
      priority: 'baja',
      status: 'pendiente',
      assignedTo: 1,
      createdBy: 1,
      dueDate: new Date('2024-01-25'),
      createdAt: new Date('2024-01-16'),
      updatedAt: new Date('2024-01-16'),
      tags: ['legal', 'expediente'],
      category: 'Legal',
      estimatedHours: 3,
      actualHours: 0,
      caseIdentifier: 'EXPEDIENTE',
      entity: 'CLIENTE GHI',
      dueDay: 'Jueves'
    },
    {
      id: 7,
      title: 'Consultoría legal',
      description: 'Consulta sobre propiedad intelectual',
      priority: 'media',
      status: 'pendiente',
      assignedTo: 1,
      createdBy: 1,
      dueDate: new Date('2024-01-05'), // Overdue
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
      tags: ['legal', 'consultoria'],
      category: 'Legal',
      estimatedHours: 4,
      actualHours: 0,
      caseIdentifier: 'CONSULTA',
      entity: 'INNOVACION JKL',
      dueDay: 'Viernes'
    }
  ];

  // ✅ Get all tasks
  getTasks(): Observable<Task[]> {
    // TODO: Replace with real API call
    // return this.apiService.Get<Task[]>('tasks').pipe(
    //   map(response => response.data)
    // );
    
    return of(this.mockTasks).pipe(delay(500)); // Simulate API delay
  }

  // ✅ Get task by ID
  getTaskById(id: number): Observable<Task> {
    // TODO: Replace with real API call
    // return this.apiService.Get<Task>(`tasks/${id}`).pipe(
    //   map(response => response.data)
    // );
    
    const task = this.mockTasks.find(t => t.id === id);
    if (!task) {
      throw new Error(`Task with ID ${id} not found`);
    }
    return of(task).pipe(delay(200));
  }

  // ✅ Create new task
  createTask(taskData: TaskCreateRequest): Observable<Task> {
    // TODO: Replace with real API call
    // return this.apiService.Post<Task>('tasks', taskData).pipe(
    //   map(response => response.data)
    // );
    
    const newTask: Task = {
      id: this.mockTasks.length + 1,
      ...taskData,
      status: 'pendiente',
      createdBy: 1, // Current user ID
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.mockTasks.push(newTask);
    return of(newTask).pipe(delay(300));
  }

  // ✅ Update existing task
  updateTask(id: number, taskData: TaskUpdateRequest): Observable<Task> {
    // TODO: Replace with real API call
    // return this.apiService.Put<Task>(`tasks/${id}`, taskData).pipe(
    //   map(response => response.data)
    // );
    
    const taskIndex = this.mockTasks.findIndex(t => t.id === id);
    if (taskIndex === -1) {
      throw new Error(`Task with ID ${id} not found`);
    }
    
    this.mockTasks[taskIndex] = {
      ...this.mockTasks[taskIndex],
      ...taskData,
      updatedAt: new Date()
    };
    
    return of(this.mockTasks[taskIndex]).pipe(delay(300));
  }

  // ✅ Delete task
  deleteTask(id: number): Observable<void> {
    // TODO: Replace with real API call
    // return this.apiService.Delete<void>(`tasks/${id}`);
    
    const taskIndex = this.mockTasks.findIndex(t => t.id === id);
    if (taskIndex === -1) {
      throw new Error(`Task with ID ${id} not found`);
    }
    
    this.mockTasks.splice(taskIndex, 1);
    return of(void 0).pipe(delay(200));
  }

  // ✅ Get tasks by status
  getTasksByStatus(status: Task['status']): Observable<Task[]> {
    return this.getTasks().pipe(
      map(tasks => tasks.filter(task => task.status === status))
    );
  }

  // ✅ Get tasks by priority
  getTasksByPriority(priority: Task['priority']): Observable<Task[]> {
    return this.getTasks().pipe(
      map(tasks => tasks.filter(task => task.priority === priority))
    );
  }

  // ✅ Get tasks assigned to user
  getTasksByUser(userId: number): Observable<Task[]> {
    return this.getTasks().pipe(
      map(tasks => tasks.filter(task => task.assignedTo === userId))
    );
  }

  // ✅ Get recent tasks (last 5)
  getRecentTasks(limit: number = 5): Observable<Task[]> {
    return this.getTasks().pipe(
      map(tasks => tasks
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, limit)
      )
    );
  }

  // ✅ Get overdue tasks
  getOverdueTasks(): Observable<Task[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return this.getTasks().pipe(
      map(tasks => tasks.filter(task => 
        task.dueDate && 
        new Date(task.dueDate) < today && 
        task.status !== 'completada'
      ))
    );
  }

  // ✅ Get task statistics
  getTaskStatistics(): Observable<{
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
    overdue: number;
  }> {
    return this.getTasks().pipe(
      map(tasks => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        return {
          total: tasks.length,
          completed: tasks.filter(t => t.status === 'completada').length,
          inProgress: tasks.filter(t => t.status === 'en_progreso').length,
          pending: tasks.filter(t => t.status === 'pendiente').length,
          overdue: tasks.filter(t => 
            t.dueDate && 
            new Date(t.dueDate) < today && 
            t.status !== 'completada'
          ).length
        };
      })
    );
  }
}
