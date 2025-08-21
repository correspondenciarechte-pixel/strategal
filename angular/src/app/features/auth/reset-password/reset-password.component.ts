import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly errorMessage = signal<string>('');
  protected readonly successMessage = signal<string>('');
  protected readonly isLoading = this.authService.isLoading;
  protected readonly email = signal<string>(''); // ✅ Added email signal

  protected resetPasswordForm: FormGroup = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]], // ✅ Added email field
    pin: ['', [Validators.required, Validators.pattern(/^\d{4}$/)]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: this.PasswordMatchValidator });

  protected showPasswordSignal = signal(false);
  protected showConfirmPasswordSignal = signal(false);

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['email']) {
        this.email.set(params['email']);
        this.resetPasswordForm.patchValue({ email: params['email'] });
      }
    });

    const navigation = this.router.getCurrentNavigation();
    if (navigation?.extras.state?.['email']) {
      this.email.set(navigation.extras.state['email']);
      this.resetPasswordForm.patchValue({ email: navigation.extras.state['email'] });
    }
  }

  protected IsFieldInvalid(fieldName: string): boolean {
    const field = this.resetPasswordForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  protected TogglePasswordVisibility(): void {
    this.showPasswordSignal.update(v => !v);
  }

  protected ToggleConfirmPasswordVisibility(): void {
    this.showConfirmPasswordSignal.update(v => !v);
  }

  protected showPassword(): boolean {
    return this.showPasswordSignal();
  }

  protected showConfirmPassword(): boolean {
    return this.showConfirmPasswordSignal();
  }

  protected GetPasswordErrors(): string[] {
    const errors = this.resetPasswordForm.get('newPassword')?.errors;
    const messages: string[] = [];
    if (!errors) return messages;
    if (errors['required']) messages.push('La contraseña es requerida');
    if (errors['minlength']) messages.push('Debe tener al menos 8 caracteres');
    return messages;
  }

  protected PasswordMatchValidator(group: FormGroup) {
    const newPassword = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { passwordMismatch: true };
  }

  protected OnSubmit(): void {
    if (this.resetPasswordForm.valid) {
      this.ClearMessages();
      
      const data = {
        email: this.resetPasswordForm.value.email,
        pin: this.resetPasswordForm.value.pin,
        newPassword: this.resetPasswordForm.value.newPassword
      };

      this.authService.ResetPassword(data)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            this.successMessage.set('¡Contraseña restablecida correctamente!');
            setTimeout(() => this.router.navigate(['/auth/login']), 2000);
          },
          error: (err) => {
            this.errorMessage.set(err.error?.message || 'Error al restablecer contraseña');
          }
        });
    } else {
      this.MarkAllFieldsAsTouched();
    }
  }

  protected ClearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  protected MarkAllFieldsAsTouched(): void {
    Object.keys(this.resetPasswordForm.controls).forEach(key => {
      this.resetPasswordForm.get(key)?.markAsTouched();
    });
  }
}