// ✅ Jarabesoft Standard: Profile Component
import { CommonModule } from '@angular/common';
import { Component, inject, signal, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';
import { RoleBadgeComponent } from '@app/shared/components/role-badge/role-badge.component';

@Component({
    selector: 'app-profile',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RoleBadgeComponent],
    templateUrl: './profile.component.html',
    styleUrls: ['./profile.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly authService = inject(AuthService);
    private readonly toastService = inject(ToastService);
    private readonly formBuilder = inject(FormBuilder);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Signals for reactive state
    protected readonly currentUser = this.authService.currentUser;
    protected readonly userFullName = this.authService.userFullName;
    protected readonly userRole = this.authService.userRole;
    protected readonly userRoleIcon = this.authService.userRoleIcon;
    protected readonly isEmailVerified = this.authService.isEmailVerified;
    protected readonly isLoading = this.authService.isLoading;

    protected readonly errorMessage = signal<string>('');
    protected readonly successMessage = signal<string>('');

    // ✅ Reactive Form
    protected readonly profileForm: FormGroup = this.formBuilder.group({
        firstName: ['', [Validators.required, Validators.minLength(2)]],
        lastName: ['', [Validators.required, Validators.minLength(2)]],
        email: [{ value: '', disabled: true }],
        phone: [''],
        department: [''],
        jobTitle: ['']
    });

    constructor() {
        this.InitializeForm();
    }

    // ✅ Initialize form with current user data
    private InitializeForm(): void {
        const user = this.currentUser();
        if (user) {
            this.profileForm.patchValue({
                firstName: user.firstName || '',
                lastName: user.lastName || '',
                email: user.email || '',
                phone: user.phone || '',
                department: user.department || '',
                jobTitle: user.jobTitle || ''
            });
        }
    }

    // ✅ Form validation helper
    protected IsFieldInvalid(fieldName: string): boolean {
        const field = this.profileForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    // ✅ Submit profile update
    protected OnSubmit(): void {
        if (this.profileForm.valid) {
            this.errorMessage.set('');
            this.successMessage.set('');

            const formData = this.profileForm.value;
            
            // TODO: Implement profile update API call
            console.log('Profile update data:', formData);
            
            // Simulated API call
            setTimeout(() => {
                this.successMessage.set('Perfil actualizado correctamente');
                this.toastService.ShowSuccess('Perfil actualizado correctamente', 'Éxito');
            }, 1000);
        }
    }

    // ✅ Reset form to original values
    protected ResetForm(): void {
        this.InitializeForm();
        this.errorMessage.set('');
        this.successMessage.set('');
    }

    // ✅ Send email verification
    protected SendVerificationEmail(): void {
        this.toastService.ShowInfo('Verificación de email enviada', 'Email');
        // TODO: Implement email verification API call
    }

    // ✅ Format date helper - Jarabesoft Standard: PascalCase
    protected FormatDate(dateString?: string): string {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }
}