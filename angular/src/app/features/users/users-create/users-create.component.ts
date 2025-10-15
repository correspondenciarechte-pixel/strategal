// ✅ Jarabesoft Standard: Users Create Component
import { CommonModule } from '@angular/common';
import { Component, inject, signal, DestroyRef, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UsersService, CreateUserDto } from '@app/core/services/users.service';
import { RoleService, Role } from '@app/core/services/role.service';

@Component({
    selector: 'app-users-create',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    template: `
        <div class="create-user-container">
            <div class="container-fluid py-4">
                <!-- Page Header -->
                <div class="row mb-4">
                    <div class="col-12">
                        <div class="page-header">
                            <div class="d-flex justify-content-between align-items-center">
                                <div>
                                    <h1 class="h3 mb-0">
                                        <i class="bi bi-person-plus me-2"></i>
                                        Crear Nuevo Usuario
                                    </h1>
                                    <p class="text-muted mb-0">Completa el formulario para agregar un nuevo usuario al sistema</p>
                                </div>
                                <button type="button" class="btn btn-outline-secondary" (click)="Cancel()">
                                    <i class="bi bi-arrow-left me-2"></i>
                                    Volver
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Create User Form -->
                <div class="row">
                    <div class="col-lg-8 col-xl-6 mx-auto">
                        <div class="card">
                            <div class="card-body p-4">
                                @if (errorMessage()) {
                                    <div class="alert alert-danger" role="alert">
                                        <i class="bi bi-exclamation-triangle me-2"></i>
                                        {{ errorMessage() }}
                                    </div>
                                }

                                @if (successMessage()) {
                                    <div class="alert alert-success" role="alert">
                                        <i class="bi bi-check-circle me-2"></i>
                                        {{ successMessage() }}
                                    </div>
                                }

                                <form [formGroup]="userForm" (ngSubmit)="OnSubmit()">
                                    <!-- First Name -->
                                    <div class="mb-3">
                                        <label for="firstName" class="form-label">
                                            Nombre <span class="text-danger">*</span>
                                        </label>
                                        <input 
                                            type="text" 
                                            class="form-control" 
                                            id="firstName" 
                                            formControlName="firstName"
                                            [class.is-invalid]="IsFieldInvalid('firstName')"
                                            placeholder="Ingresa el nombre">
                                        @if (IsFieldInvalid('firstName')) {
                                            <div class="invalid-feedback">
                                                @if (userForm.get('firstName')?.errors?.['required']) {
                                                    El nombre es requerido
                                                }
                                                @if (userForm.get('firstName')?.errors?.['minlength']) {
                                                    El nombre debe tener al menos 2 caracteres
                                                }
                                            </div>
                                        }
                                    </div>

                                    <!-- Last Name -->
                                    <div class="mb-3">
                                        <label for="lastName" class="form-label">
                                            Apellido <span class="text-danger">*</span>
                                        </label>
                                        <input 
                                            type="text" 
                                            class="form-control" 
                                            id="lastName" 
                                            formControlName="lastName"
                                            [class.is-invalid]="IsFieldInvalid('lastName')"
                                            placeholder="Ingresa el apellido">
                                        @if (IsFieldInvalid('lastName')) {
                                            <div class="invalid-feedback">
                                                @if (userForm.get('lastName')?.errors?.['required']) {
                                                    El apellido es requerido
                                                }
                                                @if (userForm.get('lastName')?.errors?.['minlength']) {
                                                    El apellido debe tener al menos 2 caracteres
                                                }
                                            </div>
                                        }
                                    </div>

                                    <!-- Email -->
                                    <div class="mb-3">
                                        <label for="email" class="form-label">
                                            Email <span class="text-danger">*</span>
                                        </label>
                                        <input 
                                            type="email" 
                                            class="form-control" 
                                            id="email" 
                                            formControlName="email"
                                            [class.is-invalid]="IsFieldInvalid('email')"
                                            placeholder="usuario@ejemplo.com">
                                        @if (IsFieldInvalid('email')) {
                                            <div class="invalid-feedback">
                                                @if (userForm.get('email')?.errors?.['required']) {
                                                    El email es requerido
                                                }
                                                @if (userForm.get('email')?.errors?.['email']) {
                                                    Ingresa un email válido
                                                }
                                            </div>
                                        }
                                    </div>

                                    <!-- Username -->
                                    <div class="mb-3">
                                        <label for="username" class="form-label">
                                            Nombre de Usuario <span class="text-danger">*</span>
                                        </label>
                                        <input 
                                            type="text" 
                                            class="form-control" 
                                            id="username" 
                                            formControlName="username"
                                            [class.is-invalid]="IsFieldInvalid('username')"
                                            placeholder="usuario123">
                                        @if (IsFieldInvalid('username')) {
                                            <div class="invalid-feedback">
                                                @if (userForm.get('username')?.errors?.['required']) {
                                                    El nombre de usuario es requerido
                                                }
                                                @if (userForm.get('username')?.errors?.['minlength']) {
                                                    El nombre de usuario debe tener al menos 3 caracteres
                                                }
                                            </div>
                                        }
                                    </div>

                                    <!-- Password -->
                                    <div class="mb-3">
                                        <label for="password" class="form-label">
                                            Contraseña <span class="text-danger">*</span>
                                        </label>
                                        <input 
                                            type="password" 
                                            class="form-control" 
                                            id="password" 
                                            formControlName="password"
                                            [class.is-invalid]="IsFieldInvalid('password')"
                                            placeholder="••••••••">
                                        @if (IsFieldInvalid('password')) {
                                            <div class="invalid-feedback">
                                                @if (userForm.get('password')?.errors?.['required']) {
                                                    La contraseña es requerida
                                                }
                                                @if (userForm.get('password')?.errors?.['minlength']) {
                                                    La contraseña debe tener al menos 6 caracteres
                                                }
                                            </div>
                                        }
                                        <small class="form-text text-muted">Mínimo 6 caracteres</small>
                                    </div>

                                    <!-- Role -->
                                    <div class="mb-4">
                                        <label for="role" class="form-label">
                                            Rol <span class="text-danger">*</span>
                                        </label>
                                        <select 
                                            class="form-select" 
                                            id="role" 
                                            formControlName="role"
                                            [class.is-invalid]="IsFieldInvalid('role')"
                                            [disabled]="isLoadingRoles()">
                                            <option value="">
                                                @if (isLoadingRoles()) {
                                                    Cargando roles...
                                                } @else {
                                                    Selecciona un rol
                                                }
                                            </option>
                                            @for (role of availableRoles(); track role.id) {
                                                <option [value]="role.name">{{ role.name }}</option>
                                            }
                                        </select>
                                        @if (IsFieldInvalid('role')) {
                                            <div class="invalid-feedback">
                                                Debes seleccionar un rol
                                            </div>
                                        }
                                        @if (isLoadingRoles()) {
                                            <small class="form-text text-muted">
                                                <span class="spinner-border spinner-border-sm me-1"></span>
                                                Cargando roles disponibles...
                                            </small>
                                        }
                                    </div>

                                    <!-- Form Actions -->
                                    <div class="d-flex gap-2 justify-content-end">
                                        <button 
                                            type="button" 
                                            class="btn btn-outline-secondary"
                                            [disabled]="isSubmitting()"
                                            (click)="Cancel()">
                                            Cancelar
                                        </button>
                                        <button 
                                            type="submit" 
                                            class="btn btn-primary"
                                            [disabled]="isSubmitting() || userForm.invalid">
                                            @if (isSubmitting()) {
                                                <span class="spinner-border spinner-border-sm me-2"></span>
                                                Creando...
                                            } @else {
                                                <i class="bi bi-check-lg me-2"></i>
                                                Crear Usuario
                                            }
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    styles: [`
        .create-user-container {
            background: var(--gray-50);
            min-height: calc(100vh - var(--navbar-height));
        }

        .page-header {
            background: white;
            padding: 2rem;
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-sm);
            border-left: 4px solid var(--primary-500);
        }

        .card {
            box-shadow: var(--shadow-sm);
            border: none;
        }

        .form-label {
            font-weight: 500;
            color: var(--gray-700);
        }

        .text-danger {
            color: var(--danger-500) !important;
        }
    `]
})
export class UsersCreateComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly router = inject(Router);
    private readonly usersService = inject(UsersService);
    private readonly roleService = inject(RoleService);
    private readonly destroyRef = inject(DestroyRef);

    protected readonly isSubmitting = signal<boolean>(false);
    protected readonly errorMessage = signal<string>('');
    protected readonly successMessage = signal<string>('');
    protected readonly availableRoles = signal<Role[]>([]);
    protected readonly isLoadingRoles = signal<boolean>(false);

    protected readonly userForm: FormGroup = this.fb.group({
        firstName: ['', [Validators.required, Validators.minLength(2)]],
        lastName: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        username: ['', [Validators.required, Validators.minLength(3)]],
        password: ['', [Validators.required, Validators.minLength(6)]],
        role: ['', Validators.required]
    });

    ngOnInit(): void {
        this.LoadRoles();
    }

    private LoadRoles(): void {
        this.isLoadingRoles.set(true);
        
        this.roleService.GetAllRoles()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (roles: Role[]) => {
                    this.availableRoles.set(roles);
                    this.isLoadingRoles.set(false);
                },
                error: (error: any) => {
                    console.error('Error cargando roles:', error);
                    this.errorMessage.set('Error al cargar los roles. Por favor, recarga la página.');
                    this.isLoadingRoles.set(false);
                }
            });
    }

    protected IsFieldInvalid(fieldName: string): boolean {
        const field = this.userForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    protected OnSubmit(): void {
        if (this.userForm.invalid) {
            Object.keys(this.userForm.controls).forEach(key => {
                this.userForm.get(key)?.markAsTouched();
            });
            return;
        }

        this.isSubmitting.set(true);
        this.errorMessage.set('');
        this.successMessage.set('');

        const formValue = this.userForm.value;

        // ✅ Send role name directly to backend (no mapping needed)
        const newUser: CreateUserDto = {
            username: formValue.username,
            firstName: formValue.firstName,
            lastName: formValue.lastName,
            email: formValue.email,
            password: formValue.password,
            role: formValue.role
        };

        this.usersService.CreateUser(newUser)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.successMessage.set('Usuario creado correctamente');
                    this.isSubmitting.set(false);
                    
                    setTimeout(() => {
                        this.router.navigate(['/users']);
                    }, 1500);
                },
                error: (error: any) => {
                    console.error('Error creando usuario:', error);
                    
                    if (error.error?.message) {
                        this.errorMessage.set(error.error.message);
                    } else if (error.status === 409) {
                        this.errorMessage.set('El email o nombre de usuario ya está en uso');
                    } else {
                        this.errorMessage.set('Error al crear el usuario. Por favor, intenta de nuevo.');
                    }
                    
                    this.isSubmitting.set(false);
                }
            });
    }

    protected Cancel(): void {
        this.router.navigate(['/users']);
    }
}