// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RegisterRequest } from '@app/core/models/user.model';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';

@Component({
    selector: 'app-register',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './register.component.html',
    styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly formBuilder = inject(FormBuilder);
    private readonly authService = inject(AuthService);
    private readonly toastService = inject(ToastService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Signals for reactive state
    protected readonly errorMessage = signal<string>('');
    protected readonly successMessage = signal<string>('');
    protected readonly isLoading = this.authService.isLoading;
    protected readonly showPassword = signal<boolean>(false);
    protected readonly showConfirmPassword = signal<boolean>(false);

    // ✅ Reactive form with enhanced validation - Fixed to match backend
    protected readonly registerForm: FormGroup = this.formBuilder.group({
        username: ['', [
            Validators.required,
            Validators.minLength(3),
            Validators.maxLength(50),
            Validators.pattern(/^[a-zA-Z0-9_-]+$/)
        ]],
        firstName: ['', [
            Validators.required,
            Validators.minLength(2),
            Validators.maxLength(50),
            Validators.pattern(/^[a-zA-ZÀ-ÿ\s]+$/)
        ]],
        lastName: ['', [
            Validators.required,
            Validators.minLength(2),
            Validators.maxLength(50),
            Validators.pattern(/^[a-zA-ZÀ-ÿ\s]+$/)
        ]],
        email: ['', [
            Validators.required,
            Validators.email,
            Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
        ]],
        password: ['', [
            Validators.required,
            Validators.minLength(8),
            this.CreatePasswordValidator()
        ]],
        confirmPassword: ['', [
            Validators.required
        ]],
        acceptTerms: [false, [
            Validators.requiredTrue
        ]]
    }, {
        validators: this.CreatePasswordMatchValidator()
    });

    // ✅ Jarabesoft Standard: PascalCase methods with descriptive names
    protected IsFieldInvalid(fieldName: string): boolean {
        const field = this.registerForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    protected TogglePasswordVisibility(): void {
        this.showPassword.update(current => !current);
    }

    protected ToggleConfirmPasswordVisibility(): void {
        this.showConfirmPassword.update(current => !current);
    }

    protected OnSubmit(): void {
        if (this.registerForm.invalid) {
            this.MarkAllFieldsAsTouched();
            this.toastService.ShowWarning(
                'Por favor, completa todos los campos requeridos correctamente',
                'Formulario Incompleto'
            );
            return;
        }

        this.errorMessage.set('');
        this.successMessage.set('');

        const userData: RegisterRequest = {
            username: this.registerForm.value.username.trim(),
            firstName: this.registerForm.value.firstName.trim(),
            lastName: this.registerForm.value.lastName.trim(),
            email: this.registerForm.value.email.trim().toLowerCase(),
            password: this.registerForm.value.password
        };

        this.authService.Register(userData)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (response) => {
                    if (response.success) {
                        this.successMessage.set('Cuenta creada exitosamente. Redirigiendo...');
                        this.toastService.ShowSuccess(
                            'Cuenta creada correctamente. ¡Bienvenido!',
                            '¡Registro Exitoso!'
                        );

                        // Small delay for better UX
                        setTimeout(() => {
                            this.router.navigate(['/dashboard']);
                        }, 1500);
                    } else {
                        const errorMsg = response.message || 'Error al crear la cuenta';
                        this.errorMessage.set(errorMsg);
                        this.toastService.ShowError(
                            errorMsg,
                            'Error de Registro'
                        );
                    }
                },
                error: (error) => {
                    console.error('Register error:', error);

                    let errorMsg = 'Error de conexión con el servidor';

                    // Enhanced error handling
                    if (error.status === 409) {
                        errorMsg = 'Este email ya está registrado. Intenta con otro email.';
                    } else if (error.status === 422) {
                        errorMsg = 'Datos inválidos. Verifica la información ingresada.';
                    } else if (error.status === 429) {
                        errorMsg = 'Demasiados intentos. Intenta nuevamente en unos minutos.';
                    } else if (error.status === 0) {
                        errorMsg = 'Sin conexión a internet. Verifica tu conectividad.';
                    } else if (error.error?.message) {
                        errorMsg = error.error.message;
                    }

                    this.errorMessage.set(errorMsg);
                    this.toastService.ShowError(
                        errorMsg,
                        'Error de Conexión'
                    );
                }
            });
    }

    protected OnFocusField(): void {
        // Clear errors when user starts typing
        if (this.errorMessage()) {
            this.errorMessage.set('');
        }
        if (this.successMessage()) {
            this.successMessage.set('');
        }
    }

    protected GetPasswordErrors(): string[] {
        const password = this.registerForm.get('password');
        if (!password?.value || !password.dirty) return [];

        const errors: string[] = [];
        const value = password.value;

        if (value.length < 8) {
            errors.push('Mínimo 8 caracteres');
        }
        if (!/[A-Z]/.test(value)) {
            errors.push('Al menos una mayúscula');
        }
        if (!/[a-z]/.test(value)) {
            errors.push('Al menos una minúscula');
        }
        if (!/[0-9]/.test(value)) {
            errors.push('Al menos un número');
        }
        if (!/[^A-Za-z0-9]/.test(value)) {
            errors.push('Al menos un símbolo especial');
        }

        return errors;
    }

    protected GetPasswordStrength(): { level: string; color: string; percentage: number } {
        const password = this.registerForm.get('password')?.value || '';
        let score = 0;

        if (password.length >= 8) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[a-z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        const levels = [
            { level: 'Muy débil', color: 'danger', percentage: 20 },
            { level: 'Débil', color: 'danger', percentage: 40 },
            { level: 'Regular', color: 'warning', percentage: 60 },
            { level: 'Buena', color: 'info', percentage: 80 },
            { level: 'Excelente', color: 'success', percentage: 100 }
        ];

        return levels[score] || levels[0];
    }

    // ✅ Jarabesoft Standard: PascalCase private methods
    private MarkAllFieldsAsTouched(): void {
        Object.keys(this.registerForm.controls).forEach(key => {
            const control = this.registerForm.get(key);
            if (control) {
                control.markAsTouched();
                control.markAsDirty();
            }
        });
    }

    private CreatePasswordValidator() {
        return (control: AbstractControl): { [key: string]: any } | null => {
            const value = control.value || '';

            const hasUpperCase = /[A-Z]/.test(value);
            const hasLowerCase = /[a-z]/.test(value);
            const hasNumeric = /[0-9]/.test(value);
            const hasSpecialChar = /[^A-Za-z0-9]/.test(value);

            const valid = hasUpperCase && hasLowerCase && hasNumeric && hasSpecialChar;

            if (!valid) {
                return { 'pattern': true };
            }

            return null;
        };
    }

    private CreatePasswordMatchValidator() {
        return (group: AbstractControl): { [key: string]: any } | null => {
            const password = group.get('password');
            const confirmPassword = group.get('confirmPassword');

            if (!password || !confirmPassword) {
                return null;
            }

            if (password.value !== confirmPassword.value) {
                confirmPassword.setErrors({ 'passwordMismatch': true });
                return { 'passwordMismatch': true };
            } else {
                // Remove the error if passwords match
                if (confirmPassword.errors?.['passwordMismatch']) {
                    delete confirmPassword.errors['passwordMismatch'];
                    if (Object.keys(confirmPassword.errors).length === 0) {
                        confirmPassword.setErrors(null);
                    }
                }
            }

            return null;
        };
    }
} 