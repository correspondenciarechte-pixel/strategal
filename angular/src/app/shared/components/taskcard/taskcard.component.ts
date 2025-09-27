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

interface Instruccion {
  id: string;
  titulo: string;
  descripcion: string;
  editing: boolean;
}

interface PoliticasProcedimientos {
  fileName: string;
  content: string;
  contentLength: number;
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
  filteredUsers: any[] = [];
  selectedUsers: any[] = [];
  searchQuery: string = '';
  showUserDropdown: boolean = false;
  
  // Case search properties
  cases: any[] = [];
  filteredCases: any[] = [];
  selectedCase: any = null;
  caseSearchQuery: string = '';
  showCaseDropdown: boolean = false;
  loading = false;
  error: string | null = null;
  submitting = false;
  requisitos: Requisito[] = [];
  documentosApoyo: Requisito[] = [];
  instrucciones: Instruccion[] = [];
  politicasProcedimientos: PoliticasProcedimientos | null = null;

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
      dueDate: [null],
      caseId: [null]
    });
  }

  ngOnInit(): void {
    this.users = [];
    this.LoadUsers();
  }

  async LoadUsers(): Promise<void> {
    this.error = null;

    try {
      const response = await firstValueFrom(
        this.apiService.Get<any[]>('users', null, 300000)
      );

      this.users = response.data || [];
      this.filteredUsers = [...this.users];
      this.error = null;
    } catch (err) {
      this.HandleUsersError(this.GetErrorMessage(err));
    } finally {
      this.cdr.detectChanges();
    }
  }

  private HandleUsersError(errorMessage: string): void {
    this.error = errorMessage;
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
    } else if (section === 'instrucciones') {
      const newId = `instruccion_${Date.now()}`;
      const newInstruccion: Instruccion = {
        id: newId,
        titulo: '',
        descripcion: '',
        editing: true
      };
      this.instrucciones.push(newInstruccion);
      this.cdr.detectChanges();
    }
  }

  RemoveRequisito(index: number, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos.splice(index, 1);
    } else if (section === 'documentos-apoyo') {
      this.documentosApoyo.splice(index, 1);
    } else if (section === 'instrucciones') {
      this.instrucciones.splice(index, 1);
    }
    this.cdr.detectChanges();
  }

  RemoveInstruccion(index: number): void {
    this.instrucciones.splice(index, 1);
    this.cdr.detectChanges();
  }

  StartEdit(index: number, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos[index].editing = true;
    } else if (section === 'documentos-apoyo') {
      this.documentosApoyo[index].editing = true;
    } else if (section === 'instrucciones') {
      this.instrucciones[index].editing = true;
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
    } else if (section === 'documentos-apoyo') {
      this.documentosApoyo[index].label = newLabel || this.documentosApoyo[index].label;
      this.documentosApoyo[index].editing = false;
    } else if (section === 'instrucciones') {
      this.instrucciones[index].titulo = newLabel || this.instrucciones[index].titulo;
      this.instrucciones[index].editing = false;
    }
    this.cdr.detectChanges();
  }

  SaveInstruccion(index: number, titulo: string, descripcion: string): void {
    this.instrucciones[index].titulo = titulo || this.instrucciones[index].titulo;
    this.instrucciones[index].descripcion = descripcion || this.instrucciones[index].descripcion;
    this.instrucciones[index].editing = false;
    this.cdr.detectChanges();
  }

  CancelEdit(index: number, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos[index].editing = false;
    } else if (section === 'documentos-apoyo') {
      this.documentosApoyo[index].editing = false;
    } else if (section === 'instrucciones') {
      this.instrucciones[index].editing = false;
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

  OnPoliticasFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validar tipo de archivo
      const allowedTypes = ['.txt', '.doc', '.docx'];
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      
      if (!allowedTypes.includes(fileExtension)) {
        this.error = 'Solo se permiten archivos TXT, DOC y DOCX';
        this.cdr.detectChanges();
        return;
      }

      // Validar tamaño (máximo 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        this.error = 'El archivo no puede ser mayor a 10MB';
        this.cdr.detectChanges();
        return;
      }

      this.ReadFileContent(file);
    }
  }

  private ReadFileContent(file: File): void {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        let content = '';
        
        if (file.name.toLowerCase().endsWith('.txt')) {
          content = e.target?.result as string || '';
        } else if (file.name.toLowerCase().endsWith('.doc') || file.name.toLowerCase().endsWith('.docx')) {
          // Para archivos DOC/DOCX, por ahora solo mostramos el nombre
          // En una implementación real, necesitarías una librería como mammoth.js
          content = `[Archivo DOC/DOCX: ${file.name}]\n\nNota: Para extraer el contenido completo de archivos DOC/DOCX, se requiere una librería especializada como mammoth.js. Por ahora, solo se guarda el nombre del archivo.`;
        }

        this.politicasProcedimientos = {
          fileName: file.name,
          content: content,
          contentLength: content.length
        };

        this.error = null;
        this.cdr.detectChanges();
      } catch (error) {
        this.error = 'Error al leer el archivo';
        this.cdr.detectChanges();
      }
    };

    reader.onerror = () => {
      this.error = 'Error al leer el archivo';
      this.cdr.detectChanges();
    };

    if (file.name.toLowerCase().endsWith('.txt')) {
      reader.readAsText(file, 'UTF-8');
    } else {
      // Para archivos DOC/DOCX, simulamos la lectura
      reader.readAsText(file);
    }
  }

  RemovePoliticasProcedimientos(): void {
    this.politicasProcedimientos = null;
    
    const fileInput = document.getElementById('politicas-file') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
    
    this.cdr.detectChanges();
  }

  // Métodos para búsqueda y selección de usuarios
  OnUserSearch(event: any): void {
    this.searchQuery = event.target.value;
    
    if (this.searchQuery.length > 0) {
      this.SearchUsersInBackend(this.searchQuery);
      this.showUserDropdown = true;
    } else {
      this.filteredUsers = [...this.users];
      this.showUserDropdown = false;
    }
    
    this.cdr.detectChanges();
  }

  async SearchUsersInBackend(query: string): Promise<void> {
    try {
      // Parámetros de búsqueda para el backend
      const searchParams = {
        search: query,
        limit: 20 // Limitar resultados para mejor rendimiento
      };

      const response = await firstValueFrom(
        this.apiService.Get<any[]>('users/GetAllUsersBySearch', searchParams, 300000)
      );

      this.filteredUsers = response.data || [];
      this.error = null;
    } catch (err) {
      this.error = this.GetErrorMessage(err);
      this.filteredUsers = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  FilterUsers(): void {
    if (!this.searchQuery.trim()) {
      this.filteredUsers = [...this.users];
      return;
    }

    const query = this.searchQuery.toLowerCase();
    this.filteredUsers = this.users.filter(user => 
      user.firstName?.toLowerCase().includes(query) ||
      user.lastName?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query)
    );
  }

  SelectUser(user: any): void {
    if (!this.selectedUsers.find(u => u.id === user.id)) {
      this.selectedUsers.push(user);
    }
    this.searchQuery = '';
    this.showUserDropdown = false;
    this.filteredUsers = [...this.users];
    this.cdr.detectChanges();
  }

  RemoveSelectedUser(userId: number): void {
    this.selectedUsers = this.selectedUsers.filter(u => u.id !== userId);
    this.cdr.detectChanges();
  }

  OnUserInputFocus(): void {
    if (this.searchQuery.length > 0) {
      this.showUserDropdown = true;
    }
  }

  OnUserInputBlur(): void {
    // Delay para permitir clicks en el dropdown
    setTimeout(() => {
      this.showUserDropdown = false;
      this.cdr.detectChanges();
    }, 200);
  }

  // Métodos para búsqueda y selección de casos
  OnCaseSearch(event: any): void {
    this.caseSearchQuery = event.target.value;
    
    if (this.caseSearchQuery.length > 0) {
      this.SearchCasesInBackend(this.caseSearchQuery);
      this.showCaseDropdown = true;
    } else {
      this.filteredCases = [];
      this.showCaseDropdown = false;
    }
    
    this.cdr.detectChanges();
  }

  async SearchCasesInBackend(query: string): Promise<void> {
    try {
      // Parámetros de búsqueda para el backend
      const searchParams = {
        search: query
      };

      const response = await firstValueFrom(
        this.apiService.Get<any[]>('case-files/GetCaseBySearch', searchParams, 300000)
      );

      this.filteredCases = response.data || [];
      this.error = null;
    } catch (err) {
      this.error = this.GetErrorMessage(err);
      this.filteredCases = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  SelectCase(caseItem: any): void {
    this.selectedCase = caseItem;
    this.taskForm.get('caseId')?.setValue(caseItem.id);
    this.caseSearchQuery = caseItem.caseNumber;
    this.showCaseDropdown = false;
    this.filteredCases = [];
    this.cdr.detectChanges();
  }

  RemoveSelectedCase(): void {
    this.selectedCase = null;
    this.taskForm.get('caseId')?.setValue(null);
    this.caseSearchQuery = '';
    this.cdr.detectChanges();
  }

  OnCaseInputFocus(): void {
    if (this.caseSearchQuery.length > 0) {
      this.showCaseDropdown = true;
    }
  }

  OnCaseInputBlur(): void {
    // Delay para permitir clicks en el dropdown
    setTimeout(() => {
      this.showCaseDropdown = false;
      this.cdr.detectChanges();
    }, 200);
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
        status: null as any,
        assignedToIds: this.selectedUsers.length > 0 ? this.selectedUsers.map(u => u.id) : undefined,
        dueDate: formValues.dueDate ? new Date(formValues.dueDate).toISOString() : undefined,
        politicasProcedimientos: this.politicasProcedimientos?.content || undefined
      };

      // Determinar el ID del caso a usar
      const caseIdToUse = this.caseFileId || formValues.caseId;

      if (caseIdToUse) {
        // Crear tarea para un caso específico
        this.apiService.Post(`tasks/case-file/${caseIdToUse}`, taskData).subscribe({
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
      priority: 'media'
    });
    
    this.requisitos = [];
    this.documentosApoyo = [];
    this.instrucciones = [];
    this.politicasProcedimientos = null;
    this.selectedUsers = [];
    this.searchQuery = '';
    this.showUserDropdown = false;
    this.selectedCase = null;
    this.caseSearchQuery = '';
    this.showCaseDropdown = false;
    this.filteredCases = [];
    
    this.error = null;
    this.taskCreated.emit(response.data);
    this.cdr.detectChanges();
  }

  private HandleSubmitSuccess(response: any): void {
    const message = response?.message || 'Caso guardado correctamente';
    
    alert(message);
    
    this.taskForm.reset({
      priority: 'media'
    });
    
    this.requisitos = [];
    this.documentosApoyo = [];
    this.instrucciones = [];
    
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