import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClientService } from '@app/core/services/client.service';
import { ToastService } from '@app/core/services/toast.service';
import { Client } from '@app/core/models/client.interface';

@Component({
  selector: 'app-client-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './client-form.component.html',
  styleUrl: './client-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ClientFormComponent implements OnInit, OnChanges {
  private readonly clientService = inject(ClientService);
  private readonly toastService = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() isVisible: boolean = false;
  @Input() clientId?: number;
  @Output() isVisibleChange = new EventEmitter<boolean>();
  @Output() clientCreated = new EventEmitter<Client>();
  @Output() clientUpdated = new EventEmitter<Client>();

  protected clientForm: FormGroup;
  protected isSubmitting: boolean = false;
  protected isLoading: boolean = false;
  protected isEditMode: boolean = false;

  constructor() {
    this.clientForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phoneNumber: [''],
      observations: ['']
    });
  }

  ngOnInit(): void {
    if (this.isVisible) {
      this.InitializeForm();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    const isVisibleChanged = changes['isVisible'];
    const clientIdChanged = changes['clientId'];
    
    if (isVisibleChanged && isVisibleChanged.currentValue === true) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          this.InitializeForm();
        });
      });
    }
    else if (clientIdChanged && this.isVisible && this.clientId) {
      this.isEditMode = true;
      this.LoadClient(this.clientId);
    }
    else if (isVisibleChanged && isVisibleChanged.currentValue === false) {
      this.ResetForm();
      this.isEditMode = false;
      this.isLoading = false;
    }
  }

  protected async InitializeForm(): Promise<void> {
    const currentClientId = this.clientId;
    this.isEditMode = !!currentClientId;
    
    if (this.isEditMode && currentClientId) {
      this.LoadClient(currentClientId);
    } else {
      this.ResetForm();
    }
  }

  protected async LoadClient(id: number): Promise<void> {
    this.isLoading = true;
    this.cdr.detectChanges();

    this.clientService.GetById(id).subscribe({
      next: (response) => {
        console.log('Respuesta completa:', response);
        
        let client: Client | null = null;
        if (response.success && response.data) {
          const data = response.data as any;
          if (data.data && typeof data.data === 'object' && data.data.id) {
            client = data.data as Client;
          } else if (data.id) {
            client = data as Client;
          }
        }
        
        if (client) {
          let phoneValue = client.phoneNumber || '';
          if (phoneValue.startsWith('+52')) {
            phoneValue = phoneValue.substring(3);
          } else if (phoneValue.startsWith('52')) {
            phoneValue = phoneValue.substring(2);
          }

          this.clientForm.patchValue({
            name: client.name || '',
            email: client.email || '',
            phoneNumber: phoneValue,
            observations: client.observations || ''
          });
          
          this.cdr.markForCheck();
          this.isLoading = false;
          this.cdr.detectChanges();
        } else {
          console.error('No se pudo extraer el cliente de la respuesta:', response);
          this.toastService.ShowError('Error al cargar los datos del cliente');
          this.isLoading = false;
          this.CloseModal();
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Error al cargar cliente:', error);
        this.toastService.ShowError('Error al cargar los datos del cliente');
        this.isLoading = false;
        this.CloseModal();
        this.cdr.detectChanges();
      }
    });
  }

  protected ResetForm(): void {
    this.clientForm.reset();
    this.clientForm.patchValue({
      name: '',
      email: '',
      phoneNumber: '',
      observations: ''
    });
    this.clientForm.markAsPristine();
    this.clientForm.markAsUntouched();
    this.isSubmitting = false;
    this.cdr.detectChanges();
  }

  protected GetFieldError(fieldName: string): string | null {
    const field = this.clientForm.get(fieldName);
    if (!field || !field.errors || !field.touched) {
      return null;
    }

    if (field.errors['required']) {
      return 'Este campo es requerido';
    }

    if (field.errors['email']) {
      return 'Correo electrónico inválido';
    }

    if (field.errors['minlength']) {
      return `Mínimo ${field.errors['minlength'].requiredLength} caracteres`;
    }

    return null;
  }

  protected OnPhoneBlur(): void {
    const phoneControl = this.clientForm.get('phoneNumber');
    if (phoneControl && phoneControl.value) {
      let phoneValue = phoneControl.value.trim().replace(/\s+/g, '');
      
      phoneValue = phoneValue.replace(/[^\d+]/g, '');
      
      if (phoneValue.startsWith('+52')) {
        phoneValue = phoneValue.substring(3);
      }
      
      if (phoneValue.length > 0) {
        phoneControl.setValue(phoneValue, { emitEvent: false });
      }
    }
    this.cdr.detectChanges();
  }

  private FormatPhoneNumber(phone: string | undefined): string | undefined {
    if (!phone || !phone.trim()) {
      return undefined;
    }

    let phoneValue = phone.trim().replace(/\s+/g, '');
    
    phoneValue = phoneValue.replace(/\D/g, '');
    
    if (phoneValue.startsWith('52')) {
      phoneValue = phoneValue.substring(2);
    }
    
    if (phoneValue.length > 0) {
      return `+52${phoneValue}`;
    }
    
    return undefined;
  }

  protected OnSubmit(): void {
    if (this.clientForm.invalid) {
      this.clientForm.markAllAsTouched();
      this.toastService.ShowError('Por favor, complete todos los campos requeridos');
      this.cdr.detectChanges();
      return;
    }

    this.isSubmitting = true;
    this.cdr.detectChanges();

    const formValue = this.clientForm.value;
    const clientData = {
      name: formValue.name.trim(),
      email: formValue.email.trim().toLowerCase(),
      phoneNumber: this.FormatPhoneNumber(formValue.phoneNumber),
      observations: formValue.observations?.trim() || undefined
    };

    if (this.isEditMode && this.clientId) {
      // Modo edición
      this.clientService.Update(this.clientId, clientData).subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.toastService.ShowSuccess('Cliente actualizado exitosamente');
            this.clientUpdated.emit(response.data);
            this.CloseModal();
          } else {
            this.toastService.ShowError(response.message || 'Error al actualizar el cliente');
            this.isSubmitting = false;
            this.cdr.detectChanges();
          }
        },
        error: (error) => {
          console.error('Error al actualizar cliente:', error);
          const errorMessage = error?.error?.message || error?.message || 'Error al actualizar el cliente';
          this.toastService.ShowError(errorMessage);
          this.isSubmitting = false;
          this.cdr.detectChanges();
        }
      });
    } else {
      // Modo creación
      this.clientService.Create(clientData).subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.toastService.ShowSuccess('Cliente creado exitosamente');
            this.clientCreated.emit(response.data);
            this.CloseModal();
          } else {
            this.toastService.ShowError(response.message || 'Error al crear el cliente');
            this.isSubmitting = false;
            this.cdr.detectChanges();
          }
        },
        error: (error) => {
          console.error('Error al crear cliente:', error);
          const errorMessage = error?.error?.message || error?.message || 'Error al crear el cliente';
          this.toastService.ShowError(errorMessage);
          this.isSubmitting = false;
          this.cdr.detectChanges();
        }
      });
    }
  }

  protected CloseModal(): void {
    this.isVisible = false;
    this.isVisibleChange.emit(false);
    this.isEditMode = false;
    this.isLoading = false;
    this.ResetForm();
  }
}

