import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { VerifyEmailRequest } from '@app/core/models/user.model';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './verify-email.component.html',
  styleUrls: ['./verify-email.component.scss']
})
export class VerifyEmailComponent {
  // Dependency Injection using inject() - Angular 19 best practice
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // Signals for reactive state - Jarabesoft Standard: descriptive names
  protected readonly errorMessage = signal<string>('');
  protected readonly successMessage = signal<string>('');
  protected readonly isLoading = this.authService.isLoading;
  protected readonly currentUserEmail = signal<string>('');

  // Reactive form
  protected readonly verifyEmailForm: FormGroup = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    verificationCode: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
  });

  constructor() {
    this.InitializeUserEmail();
  }

  // Jarabesoft Standard: PascalCase for functions
  private InitializeUserEmail(): void {
    const currentUser = this.authService.currentUser();
    if (currentUser?.email) {
      this.currentUserEmail.set(currentUser.email);
      this.verifyEmailForm.patchValue({ email: currentUser.email });
    }
  }

  protected IsFieldInvalid(fieldName: string): boolean {
    const field = this.verifyEmailForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  protected OnSubmit(): void {
    if (this.verifyEmailForm.valid) {
      this.ClearMessages();

      const verificationData: VerifyEmailRequest = {
        email: this.verifyEmailForm.value.email,
        verificationCode: this.verifyEmailForm.value.verificationCode
      };

      this.authService.VerifyEmail(verificationData)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            if (response.success) {
              this.successMessage.set('Email verified successfully. Redirecting...');
              setTimeout(() => {
                this.router.navigate(['/dashboard']);
              }, 2000);
            } else {
              this.errorMessage.set(response.message || 'Error verifying email');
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

  protected ResendVerificationCode(): void {
    const userEmail = this.currentUserEmail() || this.verifyEmailForm.value.email;

    if (!userEmail) {
      this.errorMessage.set('Please enter your email');
      return;
    }

    this.ClearMessages();

    this.authService.ResendVerificationCode(userEmail)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (response.success) {
            this.successMessage.set('Verification code resent successfully');
          } else {
            this.errorMessage.set(response.message || 'Error resending code');
          }
        },
        error: (error) => {
          this.errorMessage.set(error.error?.message || 'Server connection error');
        }
      });
  }

  // Jarabesoft Standard: Functions with specific responsibility
  private ClearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private MarkAllFieldsAsTouched(): void {
    Object.keys(this.verifyEmailForm.controls).forEach(key => {
      this.verifyEmailForm.get(key)?.markAsTouched();
    });
  }
} 