import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';
import { RoleService } from '@app/core/services/role.service';
import { ToastService } from '@app/core/services/toast.service';
import { RoleBadgeComponent } from '../role-badge/role-badge.component';

@Component({
    selector: 'app-navbar',
    standalone: true,
    imports: [CommonModule, RouterLink, RoleBadgeComponent],
    templateUrl: './navbar.component.html',
    styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent {
    // ✅ Dependency injection with inject()
    private readonly authService = inject(AuthService);
    protected readonly roleService = inject(RoleService); // ✅ Changed to protected for template access
    private readonly toastService = inject(ToastService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Signals for reactive state
    protected readonly isAuthenticated = this.authService.isAuthenticated;
    protected readonly currentUser = this.authService.currentUser;
    protected readonly userFullName = this.authService.userFullName;
    protected readonly userRole = this.authService.userRole;
    protected readonly userRoleDisplay = this.authService.userRoleDisplay;
    protected readonly userRoleIcon = this.authService.userRoleIcon;

    // ✅ Role-based computed properties - Fixed method calls
    protected readonly isSuperAdmin = this.authService.isSuperAdmin;
    protected readonly isAdmin = this.authService.isAdmin;
    protected readonly isAdminOrHigher = this.authService.isAdminOrHigher;
    
    // ✅ Jarabesoft Standard: Create computed signals for reactive permissions
    protected readonly canManageUsers = computed(() => this.roleService.CanManageUsers());
    protected readonly canViewReports = computed(() => this.roleService.CanViewReports());
    protected readonly canManageSystem = computed(() => this.roleService.CanManageSystem());
    protected readonly canAccessAuditLogs = computed(() => this.roleService.CanAccessAuditLogs());

    // ✅ PascalCase method names
    protected Logout(): void {
        this.authService.Logout()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.router.navigate(['/auth/login']);
                },
                error: (error) => {
                    console.error('Logout error:', error);
                    // Force navigation even on error
                    this.router.navigate(['/auth/login']);
                }
            });
    }

    protected NavigateToUserManagement(): void {
        if (!this.canManageUsers()) {
            this.toastService.ShowError(
                'You do not have permission to manage users',
                'Access Denied'
            );
            return;
        }

        // In real app: this.router.navigate(['/admin/users']);
        this.toastService.ShowInfo(
            'Navigating to User Management...',
            'Navigation'
        );
    }

    protected NavigateToReports(): void {
        if (!this.canViewReports()) {
            this.toastService.ShowError(
                'You do not have permission to view reports',
                'Access Denied'
            );
            return;
        }

        // In real app: this.router.navigate(['/reports']);
        this.toastService.ShowInfo(
            'Navigating to Reports...',
            'Navigation'
        );
    }

    protected NavigateToSystemSettings(): void {
        if (!this.canManageSystem()) {
            this.toastService.ShowError(
                'You do not have permission to access system settings',
                'Access Denied'
            );
            return;
        }

        // In real app: this.router.navigate(['/admin/settings']);
        this.toastService.ShowInfo(
            'Navigating to System Settings...',
            'Navigation'
        );
    }

    protected NavigateToAuditLogs(): void {
        if (!this.canAccessAuditLogs()) {
            this.toastService.ShowError(
                'You do not have permission to access audit logs',
                'Access Denied'
            );
            return;
        }

        // In real app: this.router.navigate(['/admin/audit']);
        this.toastService.ShowInfo(
            'Navigating to Audit Logs...',
            'Navigation'
        );
    }

    protected ViewProfile(): void {
        // In real app: this.router.navigate(['/profile']);
        this.toastService.ShowInfo(
            'Navigating to Profile...',
            'Navigation'
        );
    }

    protected SwitchRole(): void {
        // This would be for role switching functionality (if supported)
        this.toastService.ShowInfo(
            'Role switching is not implemented in this demo',
            'Feature Info'
        );
    }
} 