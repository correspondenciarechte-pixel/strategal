import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  protected readonly errorMessage = signal<string>('');
  protected readonly successMessage = signal<string>('');
  protected readonly isLoading = this.authService.isLoading;
  protected readonly isEmailSent = signal<boolean>(false);
  protected sentEmail = signal<string>('');

  protected readonly forgotPasswordForm: FormGroup = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]]
  });

  protected IsFieldInvalid(fieldName: string): boolean {
    const field = this.forgotPasswordForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  protected OnSubmit(): void {
    if (this.forgotPasswordForm.valid) {
      this.ClearMessages();

      const email = this.forgotPasswordForm.value.email;

      this.authService.ForgotPassword({ email })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            if (response.success) {
              this.isEmailSent.set(true);
              this.sentEmail.set(email);
              this.successMessage.set(
                'Se ha enviado un PIN de recuperación a tu correo. Revisa tu bandeja de entrada y spam.'
              );
              this.ResetFormAfterSuccess();
            } else {
              this.errorMessage.set(response.message || 'Error enviando el correo de recuperación');
            }
          },
          error: (error) => {
            this.errorMessage.set(error.error?.message || 'Error de conexión con el servidor');
          }
        });
    } else {
      this.MarkAllFieldsAsTouched();
    }
  }

  protected ContinueToReset(): void {
    const email = this.sentEmail();
    if (email) {
      this.router.navigate(['/auth/reset-password'], { queryParams: { email } });
    }
  }

  protected SendAnotherEmail(): void {
    const email = this.sentEmail();
    if (email) {
      this.ClearMessages();
      
      this.authService.ForgotPassword({ email })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            if (response.success) {
              this.successMessage.set(
                'Se ha reenviado el PIN de recuperación a tu correo. Revisa tu bandeja de entrada y spam.'
              );
            } else {
              this.errorMessage.set(response.message || 'Error reenviando el correo de recuperación');
            }
          },
          error: (error) => {
            this.errorMessage.set(error.error?.message || 'Error de conexión con el servidor');
          }
        });
    }
  }

  private ClearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private ResetFormAfterSuccess(): void {
    this.forgotPasswordForm.get('email')?.disable();
  }

  private MarkAllFieldsAsTouched(): void {
    Object.keys(this.forgotPasswordForm.controls).forEach(key => {
      this.forgotPasswordForm.get(key)?.markAsTouched();
    });
  }
}