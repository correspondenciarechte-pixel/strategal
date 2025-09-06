import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, computed, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';
import { RoleService } from '@app/core/services/role.service';
import { SidebarService } from '@app/core/services/sidebar.service';
import { ToastService } from '@app/core/services/toast.service';
import { RoleBadgeComponent } from '../role-badge/role-badge.component';

@Component({
    selector: 'app-navbar',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './navbar.component.html',
    styleUrls: ['./navbar.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class NavbarComponent {
    // ✅ Dependency injection with inject()
    private readonly authService = inject(AuthService);
    protected readonly roleService = inject(RoleService); // ✅ Changed to protected for template access
    private readonly sidebarService = inject(SidebarService);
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

    // ✅ Mobile sidebar toggle - Jarabesoft Standard
    protected ToggleSidebar(): void {
        this.sidebarService.ToggleSidebar();
    }

    // ✅ User Profile Navigation - Jarabesoft Standard
    protected ViewProfile(): void {
        this.router.navigate(['/settings/profile']);
    }

    // ✅ Email Verification Navigation - Jarabesoft Standard
    protected ViewEmailVerification(): void {
        this.router.navigate(['/auth/verify-email']);
    }

    // ✅ Home Navigation - Jarabesoft Standard
    protected NavigateToHome(): void {
        if (this.isAuthenticated()) {
            this.router.navigate(['/dashboard']);
        } else {
            this.router.navigate(['/']);
        }
    }

    GetUserInitials(): string {
        const fullName = this.userFullName();
        
        if (!fullName) return 'U';
        
        const words = fullName.trim().split(' ');
        
        if (words.length === 1) {
            return words[0].substring(0, 2).toUpperCase();
        } else {
            return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
        }
    }
} 