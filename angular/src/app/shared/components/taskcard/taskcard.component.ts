import { ChangeDetectionStrategy, Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { CommonModule } from '@angular/common';
import { firstValueFrom, Observable } from 'rxjs';
import { RouterModule } from '@angular/router';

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
  
  caseForm: FormGroup;
  users: any[] = [];
  loading = false;
  error: string | null = null;
  submitting = false;
  requisitos: Requisito[] = [];
  documentosApoyo: Requisito[] = []; 

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {
    this.caseForm = this.fb.group({
      module: ['TJAJAL', Validators.required],
      caseNumber: ['', Validators.required],
      currentStage: [''],
      observations: [''],
      userId: [[], Validators.required],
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
    if (this.caseForm.valid) {
      this.submitting = true;
      this.error = null;

      const formValues = this.caseForm.value;
      const userIds = Array.isArray(formValues.userId)
        ? formValues.userId.map((id: string | number) => Number(id))
        : [];

      const additionalData = {
        module: formValues.module,
        caseNumber: formValues.caseNumber,
        currentStage: formValues.currentStage || '',
        observations: formValues.observations || '',
        userId: JSON.stringify(userIds)
      }as any;

      const allFiles: File[] = [];
      
      this.requisitos.forEach((req, index) => {
        if (req.file) {
          const newFile = new File([req.file], `requisito_${index}_${req.file.name}`, {
            type: req.file.type,
            lastModified: req.file.lastModified
          });
          allFiles.push(newFile);
        }
      });

      this.documentosApoyo.forEach((doc, index) => {
        if (doc.file) {
          const newFile = new File([doc.file], `apoyo_${index}_${doc.file.name}`, {
            type: doc.file.type,
            lastModified: doc.file.lastModified
          });
          allFiles.push(newFile);
        }
      });

      const requisitosNames = this.requisitos
      .filter(req => req.file)
      .map(req => req.label);
    
    const documentosNames = this.documentosApoyo
      .filter(doc => doc.file)
      .map(doc => doc.label);

    additionalData.requisitosNames = JSON.stringify(requisitosNames);
    additionalData.documentosApoyoNames = JSON.stringify(documentosNames);

      this.UploadMultipleFiles('case-files', allFiles, additionalData).subscribe({
        next: (response) => {
          try {
            this.HandleSubmitSuccess(response);
          } catch (err) {
            this.HandleSubmitError('Error procesando la respuesta del servidor');
          }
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

  private HandleSubmitSuccess(response: any): void {
    const message = response?.message || 'Caso guardado correctamente';
    
    alert(message);
    
    this.caseForm.reset({
      module: 'TJAJAL',
      userId: []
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
    Object.keys(this.caseForm.controls).forEach(key => {
      const control = this.caseForm.get(key);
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
    const currentValues = this.caseForm.get('userId')?.value || [];
    return currentValues.includes(userId);
  }

  toggleUser(userId: any): void {
    const currentValues = this.caseForm.get('userId')?.value || [];
    const index = currentValues.indexOf(userId);
    
    if (index === -1) {
      currentValues.push(userId);
    } else {
      currentValues.splice(index, 1);
    }
    
    this.caseForm.get('userId')?.setValue(currentValues);
    this.caseForm.get('userId')?.markAsTouched();
  }
}