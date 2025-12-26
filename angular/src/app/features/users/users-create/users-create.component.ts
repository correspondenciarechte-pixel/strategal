import { CommonModule } from '@angular/common';
import { Component, inject, signal, DestroyRef, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, ValidatorFn, AbstractControl } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UsersService, CreateUserDto } from '@app/core/services/users.service';
import { RoleService, Role } from '@app/core/services/role.service';

@Component({
    selector: 'app-users-create',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: 'users-create.component.html',
    styles: [`
        .create-user-container {
            background: var(--gray-50);
            min-height: calc(100vh - var(--navbar-height));
            padding-bottom: 2rem;
        }

        .page-header {
            background: linear-gradient(120deg, rgba(79, 141, 247, 0.15), rgba(13, 60, 140, 0.05));
            padding: 2rem;
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-sm);
            border-left: 4px solid var(--primary-500);
            border: 1px solid var(--gray-200);
        }

        .card {
            box-shadow: var(--shadow-xs);
            border: 1px solid var(--gray-200);
            border-radius: var(--radius-lg);
        }

        .form-label {
            font-weight: 500;
            color: var(--gray-700);
            display: flex;
            align-items: center;
            gap: 0.35rem;
        }

        .text-danger {
            color: var(--danger-500) !important;
        }

        .form-control {
            border-radius: var(--radius-md);
            border: 1px solid var(--gray-300);
        }

        .input-group .btn {
            border-radius: 0 var(--radius-md) var(--radius-md) 0;
        }

        .custom-select-wrapper {
            position: relative;
        }

        .custom-select {
            appearance: none;
            padding-right: 2.5rem;
            border-radius: var(--radius-md);
            border: 1px solid var(--gray-300);
        }

        .select-caret {
            position: absolute;
            right: 0.9rem;
            top: 50%;
            transform: translateY(-50%);
            pointer-events: none;
            color: var(--gray-600);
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
    protected showPassword = false;
    protected showConfirmPassword = false;

    protected readonly userForm: FormGroup = this.fb.group({
        firstName: ['', [Validators.required, Validators.minLength(2)]],
        lastName: ['', [Validators.required, Validators.minLength(2)]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', [Validators.required, Validators.minLength(6)]],
        role: ['', Validators.required]
    }, { validators: this.MatchPasswordsValidator() });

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
                    this.errorMessage.set('Error al cargar los roles. Por favor, recarga la pagina.');
                    this.isLoadingRoles.set(false);
                }
            });
    }

    protected IsFieldInvalid(fieldName: string): boolean {
        const field = this.userForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    protected TogglePasswordVisibility(): void {
        this.showPassword = !this.showPassword;
    }

    protected ToggleConfirmPasswordVisibility(): void {
        this.showConfirmPassword = !this.showConfirmPassword;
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
        const newUser: CreateUserDto = {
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
                    if (error.status === 409) {
                        this.errorMessage.set('El email ya esta en uso.');
                    } else if (error.error?.message) {
                        this.errorMessage.set(error.error.message);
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

    private MatchPasswordsValidator(): ValidatorFn {
        return (group: AbstractControl) => {
            const password = group.get('password')?.value;
            const confirm = group.get('confirmPassword')?.value;
            if (password && confirm && password !== confirm) {
                group.get('confirmPassword')?.setErrors({ passwordMismatch: true });
                return { passwordMismatch: true };
            }
            return null;
        };
    }
}
