// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LoginRequest } from '@app/core/models/user.model';
import { AuthService } from '@app/core/services/auth.service';
import { LoadingService } from '@app/core/services/loading.service';
import { ToastService } from '@app/core/services/toast.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss']
})
export class LoginComponent {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly formBuilder = inject(FormBuilder);
    private readonly authService = inject(AuthService);
    private readonly loadingService = inject(LoadingService);
    private readonly toastService = inject(ToastService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Signals for reactive state
    protected readonly errorMessage = signal<string>('');
    protected readonly isLoading = this.loadingService.isLoading; // ✅ Use global loading
    protected readonly showPassword = signal<boolean>(false);

    // ✅ Reactive form with enhanced validation
    protected readonly loginForm: FormGroup = this.formBuilder.group({
        email: ['', [
            Validators.required,
            Validators.email,
            Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
        ]],
        password: ['', [
            Validators.required,
            Validators.minLength(6)
        ]],
        rememberMe: [false]
    });

    // ✅ Jarabesoft Standard: PascalCase methods with descriptive names
    protected IsFieldInvalid(fieldName: string): boolean {
        const field = this.loginForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    protected TogglePasswordVisibility(): void {
        this.showPassword.update(current => !current);
    }

    protected OnSubmit(): void {
        if (this.loginForm.invalid) {
            this.MarkAllFieldsAsTouched();
            this.toastService.ShowWarning(
                'Por favor, completa todos los campos requeridos correctamente',
                'Formulario Incompleto'
            );
            return;
        }

        this.errorMessage.set('');

        const credentials: LoginRequest = {
            email: this.loginForm.value.email.trim(),
            password: this.loginForm.value.password
        };

        this.authService.Login(credentials)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (response) => {
                    if (response.success) {
                        this.toastService.ShowSuccess(
                            'Sesión iniciada correctamente. Redirigiendo...',
                            '¡Bienvenido de vuelta!'
                        );

                        // ✅ Navigate immediately - no artificial delay
                        this.router.navigate(['/dashboard']);
                    } else {
                        const errorMsg = response.message || 'Error al iniciar sesión';
                        this.errorMessage.set(errorMsg);
                        this.toastService.ShowError(
                            errorMsg,
                            'Error de Autenticación'
                        );
                    }
                },
                error: (error) => {
                    console.error('Login error:', error);

                    let errorMsg = 'Error de conexión con el servidor';

                    // Enhanced error handling
                    if (error.status === 401) {
                        errorMsg = 'Credenciales incorrectas. Verifica tu email y contraseña.';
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

    protected OnFocusEmail(): void {
        // Clear error when user starts typing
        if (this.errorMessage()) {
            this.errorMessage.set('');
        }
    }

    protected OnFocusPassword(): void {
        // Clear error when user starts typing
        if (this.errorMessage()) {
            this.errorMessage.set('');
        }
    }

    // ✅ Jarabesoft Standard: PascalCase private methods
    private MarkAllFieldsAsTouched(): void {
        Object.keys(this.loginForm.controls).forEach(key => {
            const control = this.loginForm.get(key);
            if (control) {
                control.markAsTouched();
                control.markAsDirty();
            }
        });
    }
} 