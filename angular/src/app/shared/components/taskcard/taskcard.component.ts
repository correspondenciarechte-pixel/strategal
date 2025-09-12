import { ChangeDetectionStrategy, Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CaseFileService } from '../../../core/services/taskcard.service';
import { ApiService } from '../../../core/services/api.service';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { RouterModule } from '@angular/router';


interface Requisito {
  id: string;
  label: string;
  checked: boolean;
  file: File | null;
  fileName: string;
  editing: boolean;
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


  constructor(
    private fb: FormBuilder,
    private caseFileService: CaseFileService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {
    this.caseForm = this.fb.group({
      module: ['TJAJAL', Validators.required],
      caseNumber: ['', Validators.required],
      currentStage: [''],
      observations: [''],
      // filingDate: [''],
      userId: [[], Validators.required],
    });
  }

  ngOnInit(): void {
    this.users = [];
    this.loadUsers();
  }

    async loadUsers(): Promise<void> {
    this.loading = true;
    this.error = null;

    try {
      const response = await firstValueFrom(
        this.apiService.Get<any[]>('users', null, 300000)
      );

      this.users = response.data || [];
      this.error = null;
    } catch (err) {
      console.error('Error loading users:', err);
      this.handleUsersError(this.getErrorMessage(err));
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }


  private handleUsersError(errorMessage: string): void {
    this.error = errorMessage;
    this.loading = false;
    
    this.users = [
      { id: 1, name: 'Juan Pérez (prueba)' },
      { id: 2, name: 'María García (prueba)' }
    ];
  }

  OnFileSelected(event: any, section: string): void {
  const file = event.target.files[0];
  if (file) {
    const requisito = this.requisitos.find(r => r.id === section);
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
        editing: true
      };
      this.requisitos.push(newRequisito);
      this.cdr.detectChanges();
    }
  }

  RemoveRequisito(index: number): void {
    this.requisitos.splice(index, 1);
    this.cdr.detectChanges();
  }

  StartEdit(index: number): void {
    this.requisitos[index].editing = true;
    this.cdr.detectChanges();
    
    setTimeout(() => {
      const input = document.getElementById(`edit-input-${index}`) as HTMLInputElement;
      if (input) {
        input.focus();
        input.select();
      }
    }, 100);
  }


  RemoveFile(requisitoId: string): void {
    const requisito = this.requisitos.find(r => r.id === requisitoId);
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

      const formData = this.caseForm.value;

      const processedData = {
        ...formData,
        userId: Array.isArray(formData.userId)
          ? formData.userId.map((id: string | number) => Number(id))
          : []
      };

      this.apiService.Post<{ message?: string }>('case-files', processedData).subscribe({
        next: (response) => {
          try {
            this.handleSubmitSuccess(response);
          } catch (err) {
            console.error('Error processing response:', err);
            this.handleSubmitError('Error procesando la respuesta del servidor');
          }
        },
        error: (err) => {
          console.error('Error saving case:', err);
          this.handleSubmitError(this.getErrorMessage(err));
        },
        complete: () => {
          this.submitting = false;
          this.cdr.detectChanges();
        }
      });
    } else {
      this.markFormGroupTouched();
      this.error = 'Por favor completa todos los campos requeridos';
      this.cdr.detectChanges();
    }
  }

  private handleSubmitSuccess(response: any): void {
    const message = response?.message || 'Caso guardado correctamente';
    
    alert(message);
    
    this.caseForm.reset({
      module: 'TJAJAL',
      userId: []
    });
    
    this.error = null;
  }

  private handleSubmitError(errorMessage: string): void {
    this.error = errorMessage;
    alert(`Error al guardar el caso: ${errorMessage}`);
  }

  private getErrorMessage(error: any): string {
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

  private markFormGroupTouched(): void {
    Object.keys(this.caseForm.controls).forEach(key => {
      const control = this.caseForm.get(key);
      if (control) {
        control.markAsTouched();
      }
    });
  }

  retryLoadUsers(): void {
    this.loadUsers();
  }

  clearError(): void {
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