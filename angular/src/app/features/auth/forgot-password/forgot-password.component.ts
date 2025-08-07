import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ForgotPasswordRequest } from '@app/core/models/user.model';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent {
  // Dependency Injection using inject() - Angular 19 best practice
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  // Signals for reactive state - Jarabesoft Standard: descriptive names
  protected readonly errorMessage = signal<string>('');
  protected readonly successMessage = signal<string>('');
  protected readonly isLoading = this.authService.isLoading;
  protected readonly isEmailSent = signal<boolean>(false);

  // Reactive form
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

      const forgotPasswordData: ForgotPasswordRequest = {
        email: this.forgotPasswordForm.value.email
      };

      this.authService.ForgotPassword(forgotPasswordData)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            if (response.success) {
              this.isEmailSent.set(true);
              this.successMessage.set(
                'A recovery link has been sent to your email. ' +
                'Please check your inbox and spam folder.'
              );
              this.ResetFormAfterSuccess();
            } else {
              this.errorMessage.set(response.message || 'Error sending recovery email');
            }
          },
          error: (error) => {
            this.errorMessage.set(error.error?.message || 'Server connection error');
          }
        });
    } else {
      this.MarkAllFieldsAsTouched();
    }
  }

  protected SendAnotherEmail(): void {
    this.isEmailSent.set(false);
    this.ClearMessages();
    this.forgotPasswordForm.reset();
  }

  // Jarabesoft Standard: Functions with specific responsibility
  private ClearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private ResetFormAfterSuccess(): void {
    // Keep the email but disable the form
    this.forgotPasswordForm.get('email')?.disable();
  }

  private MarkAllFieldsAsTouched(): void {
    Object.keys(this.forgotPasswordForm.controls).forEach(key => {
      this.forgotPasswordForm.get(key)?.markAsTouched();
    });
  }
} 