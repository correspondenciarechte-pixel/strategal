import { ChangeDetectionStrategy, Component, OnInit, ChangeDetectorRef, Input, Output, EventEmitter } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { TaskService } from '../../../core/services/task.service';
import { CommonModule } from '@angular/common';
import { firstValueFrom, Observable } from 'rxjs';
import { RouterModule } from '@angular/router';
import { CreateTaskDto } from '../../../core/models/task.model';

interface Requisito {
  id: string;
  label: string;
  checked: boolean;
  file: File | null;
  fileName: string;
  editing: boolean;
  isRequirement?: boolean; 
}

@Component({
  selector: 'app-taskcard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './taskcard.component.html',
  styleUrl: './taskcard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskcardComponent implements OnInit {
  @Input() caseFileId?: number;
  @Output() taskCreated = new EventEmitter<any>();
  
  taskForm: FormGroup;
  users: any[] = [];
  loading = false;
  error: string | null = null;
  submitting = false;
  requisitos: Requisito[] = [];
  documentosApoyo: Requisito[] = []; 

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private taskService: TaskService,
    private cdr: ChangeDetectorRef
  ) {
    this.taskForm = this.fb.group({
      title: ['', Validators.required],
      description: [''],
      priority: ['media', Validators.required],
      assignedToId: [null],
      dueDate: [null],
      status: ['pendiente']
    });
  }

  ngOnInit(): void {
    this.users = [];
    this.LoadUsers();
  }

  async LoadUsers(): Promise<void> {
    this.loading = true;
    this.error = null;

    try {
      const response = await firstValueFrom(
        this.apiService.Get<any[]>('users', null, 300000)
      );

      this.users = response.data || [];
      this.error = null;
    } catch (err) {
      this.HandleUsersError(this.GetErrorMessage(err));
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  private HandleUsersError(errorMessage: string): void {
    this.error = errorMessage;
    this.loading = false;
  }

  OnFileSelected(event: any, section: string): void {
    const file = event.target.files[0];
    if (file) {
      let requisito = this.requisitos.find(r => r.id === section);
      
      if (!requisito) {
        requisito = this.documentosApoyo.find(r => r.id === section);
      }
      
      if (requisito) {
        requisito.file = file;
        requisito.fileName = file.name;
        this.cdr.detectChanges();
      }
    }
  }

  AddInfo(section: string): void {
    if (section === 'requisitos') {
      const newId = `requisito_${Date.now()}`;
      const newRequisito: Requisito = {
        id: newId,
        label: 'Nuevo requisito',
        checked: false,
        file: null,
        fileName: '',
        editing: true,
        isRequirement: true
      };
      this.requisitos.push(newRequisito);
      this.cdr.detectChanges();
    } else if (section === 'documentos-apoyo') {
      const newId = `apoyo_${Date.now()}`;
      const newDocumento: Requisito = {
        id: newId,
        label: 'Nuevo documento de apoyo',
        checked: false,
        file: null,
        fileName: '',
        editing: true,
        isRequirement: false
      };
      this.documentosApoyo.push(newDocumento);
      this.cdr.detectChanges();
    }
  }

  RemoveRequisito(index: number, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos.splice(index, 1);
    } else {
      this.documentosApoyo.splice(index, 1);
    }
    this.cdr.detectChanges();
  }

  StartEdit(index: number, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos[index].editing = true;
    } else {
      this.documentosApoyo[index].editing = true;
    }
    this.cdr.detectChanges();
    
    setTimeout(() => {
      const input = document.getElementById(`edit-input-${section}-${index}`) as HTMLInputElement;
      if (input) {
        input.focus();
        input.select();
      }
    }, 100);
  }

  SaveEdit(index: number, newLabel: string, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos[index].label = newLabel || this.requisitos[index].label;
      this.requisitos[index].editing = false;
    } else {
      this.documentosApoyo[index].label = newLabel || this.documentosApoyo[index].label;
      this.documentosApoyo[index].editing = false;
    }
    this.cdr.detectChanges();
  }

  CancelEdit(index: number, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos[index].editing = false;
    } else {
      this.documentosApoyo[index].editing = false;
    }
    this.cdr.detectChanges();
  }

  RemoveFile(requisitoId: string): void {
    let requisito = this.requisitos.find(r => r.id === requisitoId);
    
    if (!requisito) {
      requisito = this.documentosApoyo.find(r => r.id === requisitoId);
    }
    
    if (requisito) {
      requisito.file = null;
      requisito.fileName = '';
      
      const fileInput = document.getElementById(`file-${requisitoId}`) as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
      
      this.cdr.detectChanges();
    }
  }

  OnSubmit(): void {
    if (this.taskForm.valid) {
      this.submitting = true;
      this.error = null;

      const formValues = this.taskForm.value;
      
      const taskData: CreateTaskDto = {
        title: formValues.title,
        description: formValues.description || '',
        priority: formValues.priority,
        status: formValues.status,
        assignedToId: formValues.assignedToId || undefined,
        dueDate: formValues.dueDate ? new Date(formValues.dueDate).toISOString() : undefined
      };

      if (this.caseFileId) {
        // Crear tarea para un caso específico
        this.apiService.Post(`tasks/case-file/${this.caseFileId}`, taskData).subscribe({
          next: (response) => {
            this.HandleTaskSubmitSuccess(response);
          },
          error: (err) => {
            this.HandleSubmitError(this.GetErrorMessage(err));
          },
          complete: () => {
            this.submitting = false;
            this.cdr.detectChanges();
          }
        });
      } else {
        // Crear tarea general (sin caso específico)
        this.apiService.Post('tasks', taskData).subscribe({
          next: (response) => {
            this.HandleTaskSubmitSuccess(response);
          },
          error: (err) => {
            this.HandleSubmitError(this.GetErrorMessage(err));
          },
          complete: () => {
            this.submitting = false;
            this.cdr.detectChanges();
          }
        });
      }
    } else {
      this.MarkFormGroupTouched();
      this.error = 'Por favor completa todos los campos requeridos';
      this.cdr.detectChanges();
    }
  }

  private UploadMultipleFiles(endpoint: string, files: File[], additionalData?: any): Observable<any> {
    const formData = new FormData();
    
    files.forEach(file => {
      formData.append('files', file, file.name);
    });

    if (additionalData) {
      Object.keys(additionalData).forEach(key => {
        formData.append(key, additionalData[key]);
      });
    }

    return this.apiService.Post(`${endpoint}`, formData);
  }

  private HandleTaskSubmitSuccess(response: any): void {
    const message = response?.message || 'Tarea creada correctamente';
    
    alert(message);
    
    this.taskForm.reset({
      priority: 'media',
      status: 'pendiente'
    });
    
    this.requisitos = [];
    this.documentosApoyo = [];
    
    this.error = null;
    this.taskCreated.emit(response.data);
    this.cdr.detectChanges();
  }

  private HandleSubmitSuccess(response: any): void {
    const message = response?.message || 'Caso guardado correctamente';
    
    alert(message);
    
    this.taskForm.reset({
      priority: 'media',
      status: 'pendiente'
    });
    
    this.requisitos = [];
    this.documentosApoyo = [];
    
    this.error = null;
    this.cdr.detectChanges();
  }

  private HandleSubmitError(errorMessage: string): void {
    this.error = errorMessage;
    alert(`Error al guardar el caso: ${errorMessage}`);
  }

  private GetErrorMessage(error: any): string {
    if (error?.error?.message) {
      return error.error.message;
    }
    
    if (error?.message) {
      return error.message;
    }
    
    if (error?.status) {
      switch (error.status) {
        case 400:
          return 'Datos inválidos enviados al servidor';
        case 401:
          return 'No autorizado. Por favor inicia sesión nuevamente';
        case 403:
          return 'No tienes permisos para realizar esta acción';
        case 404:
          return 'Recurso no encontrado';
        case 422:
          return 'Error de validación en los datos';
        case 500:
          return 'Error interno del servidor';
        case 503:
          return 'Servicio no disponible temporalmente';
        default:
          return `Error del servidor (${error.status})`;
      }
    }
    
    if (error?.name === 'TimeoutError') {
      return 'Tiempo de espera agotado. Verifica tu conexión';
    }
    
    return 'Error inesperado. Por favor intenta nuevamente';
  }

  private MarkFormGroupTouched(): void {
    Object.keys(this.taskForm.controls).forEach(key => {
      const control = this.taskForm.get(key);
      if (control) {
        control.markAsTouched();
      }
    });
  }

  RetryLoadUsers(): void {
    this.LoadUsers();
  }

  ClearError(): void {
    this.error = null;
    this.cdr.detectChanges();
  }

  isSelected(userId: any): boolean {
    const currentValues = this.taskForm.get('assignedToId')?.value;
    return currentValues === userId;
  }

  toggleUser(userId: any): void {
    const currentValue = this.taskForm.get('assignedToId')?.value;
    
    if (currentValue === userId) {
      this.taskForm.get('assignedToId')?.setValue(null);
    } else {
      this.taskForm.get('assignedToId')?.setValue(userId);
    }
    
    this.taskForm.get('assignedToId')?.markAsTouched();
  }
}