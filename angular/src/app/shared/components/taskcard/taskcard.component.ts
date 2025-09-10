import { ChangeDetectionStrategy, Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CaseFileService } from '../../../core/services/taskcard.service';
import { ApiService } from '../../../core/services/api.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-taskcard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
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

  requisitos = [
    { id: 'interes_juridico', label: 'Interés jurídico', checked: true },
    { id: 'existencia_acto', label: 'Existencia del acto impugnado', checked: true },
    { id: 'constancia_notificacion', label: 'Constancia de notificación', checked: true },
    { id: 'solicitudes_transparencia', label: 'Solicitudes de transparencia', checked: true },
    { id: 'recibo_pago', label: 'Recibo de pago', checked: true },
    { id: 'otras_pruebas', label: 'Otras pruebas que apoyen el objetivo del juicio', checked: true }
  ];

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
      filingDate: [''],
      userId: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.users = [];
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.error = null;

    this.apiService.Get<any[]>('users', null, 300000).subscribe({
      next: (response) => {
        try {
          this.users = response.data || [];
          this.loading = false;
          this.error = null;
        } catch (err) {
          console.error('Error processing users data:', err);
          this.handleUsersError('Error procesando datos de usuarios');
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading users:', err);
        this.handleUsersError(this.getErrorMessage(err));
        this.cdr.detectChanges();
      }
    });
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
    }
  }

  AddInfo(section: string): void {
  }

  OnSubmit(): void {
    if (this.caseForm.valid) {
      this.submitting = true;
      this.error = null;

      const formData = this.caseForm.value;
      const processedData = {
        ...formData,
        userId: formData.userId ? parseInt(formData.userId, 10) : null
      };

      this.apiService.Post<any>('case-files', processedData).subscribe({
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
      userId: ''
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
}