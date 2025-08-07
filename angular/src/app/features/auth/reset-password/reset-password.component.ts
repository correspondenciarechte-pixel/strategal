import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ResetPasswordRequest } from '@app/core/models/user.model';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent implements OnInit {
  // Dependency Injection using inject() - Angular 19 best practice
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  // Signals for reactive state - Jarabesoft Standard: descriptive names
  protected readonly errorMessage = signal<string>('');
  protected readonly successMessage = signal<string>('');
  protected readonly isLoading = this.authService.isLoading;
  protected readonly resetToken = signal<string>('');
  protected readonly showPassword = signal<boolean>(false);
  protected readonly showConfirmPassword = signal<boolean>(false);

  // Reactive form with validators
  protected readonly resetPasswordForm: FormGroup = this.formBuilder.group({
    token: ['', [Validators.required]],
    newPassword: ['', [
      Validators.required,
      Validators.minLength(8),
      this.PasswordStrengthValidator
    ]],
    confirmPassword: ['', [Validators.required]]
  }, {
    validators: this.PasswordMatchValidator
  });

  ngOnInit(): void {
    this.ExtractTokenFromRoute();
  }

  // Jarabesoft Standard: PascalCase for functions, descriptive names
  private ExtractTokenFromRoute(): void {
    const tokenFromRoute = this.activatedRoute.snapshot.queryParams['token'];
    if (tokenFromRoute) {
      this.resetToken.set(tokenFromRoute);
      this.resetPasswordForm.patchValue({ token: tokenFromRoute });
    } else {
      this.errorMessage.set('Invalid or expired recovery token');
    }
  }

  // Custom Validator - Jarabesoft Standard: specific responsibility
  private PasswordStrengthValidator(control: AbstractControl): { [key: string]: any } | null {
    const password = control.value;
    if (!password) return null;

    const hasNumber = /[0-9]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasSpecial = /[#?!@$%^&*-]/.test(password);

    const isValid = hasNumber && hasUpper && hasLower && hasSpecial;
    return isValid ? null : { 'passwordStrength': true };
  }

  // Custom Validator for password matching
  private PasswordMatchValidator(group: AbstractControl): { [key: string]: any } | null {
    const password = group.get('newPassword');
    const confirmPassword = group.get('confirmPassword');

    if (!password || !confirmPassword) return null;

    return password.value === confirmPassword.value ? null : { 'passwordMismatch': true };
  }

  protected IsFieldInvalid(fieldName: string): boolean {
    const field = this.resetPasswordForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  protected IsFormInvalid(): boolean {
    return this.resetPasswordForm.invalid && (this.resetPasswordForm.dirty || this.resetPasswordForm.touched);
  }

  protected GetPasswordErrors(): string[] {
    const passwordControl = this.resetPasswordForm.get('newPassword');
    const errors: string[] = [];

    if (passwordControl?.errors && (passwordControl.dirty || passwordControl.touched)) {
      if (passwordControl.errors['required']) {
        errors.push('Password is required');
      }
      if (passwordControl.errors['minlength']) {
        errors.push('Minimum 8 characters');
      }
      if (passwordControl.errors['passwordStrength']) {
        errors.push('Must contain: uppercase, lowercase, number and symbol');
      }
    }

    return errors;
  }

  protected TogglePasswordVisibility(): void {
    this.showPassword.set(!this.showPassword());
  }

  protected ToggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword.set(!this.showConfirmPassword());
  }

  protected OnSubmit(): void {
    if (this.resetPasswordForm.valid) {
      this.ClearMessages();

      const resetData: ResetPasswordRequest = {
        token: this.resetPasswordForm.value.token,
        newPassword: this.resetPasswordForm.value.newPassword
      };

      this.authService.ResetPassword(resetData)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            if (response.success) {
              this.successMessage.set('Password reset successfully. Redirecting to login...');
              setTimeout(() => {
                this.router.navigate(['/auth/login']);
              }, 3000);
            } else {
              this.errorMessage.set(response.message || 'Error resetting password');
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

  // Jarabesoft Standard: Functions with specific responsibility
  private ClearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private MarkAllFieldsAsTouched(): void {
    Object.keys(this.resetPasswordForm.controls).forEach(key => {
      this.resetPasswordForm.get(key)?.markAsTouched();
    });
  }
} 