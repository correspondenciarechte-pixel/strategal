// ✅ Jarabesoft Standard: Profile Component
import { CommonModule } from '@angular/common';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';
import { RoleBadgeComponent } from '@app/shared/components/role-badge/role-badge.component';

@Component({
    selector: 'app-profile',
    standalone: true,
    imports: [CommonModule, RoleBadgeComponent],
    templateUrl: './profile.component.html',
    styleUrls: ['./profile.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly authService = inject(AuthService);
    private readonly toastService = inject(ToastService);

    // ✅ Signals for reactive state
    protected readonly currentUser = this.authService.currentUser;
    protected readonly userFullName = this.authService.userFullName;
    protected readonly userRole = this.authService.userRole;
    protected readonly userRoleDisplay = this.authService.userRoleDisplay;
    protected readonly userRoleIcon = this.authService.userRoleIcon;
    protected readonly isEmailVerified = this.authService.isEmailVerified;
    protected readonly isLoading = this.authService.isLoading;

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