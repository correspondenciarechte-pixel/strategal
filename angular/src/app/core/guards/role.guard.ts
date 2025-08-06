// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionAction, UserRole } from '../models/user.model';
import { AuthService } from '../services/auth.service';
import { RoleService } from '../services/role.service';
import { ToastService } from '../services/toast.service';

// ✅ Functional Guards - Angular 19 best practice

// ✅ SuperAdmin only access
export const superAdminGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const roleService = inject(RoleService);
    const router = inject(Router);
    const toastService = inject(ToastService);

    if (!authService.isAuthenticated()) {
        router.navigate(['/auth/login']);
        return false;
    }

    if (roleService.isSuperAdmin()) {
        return true;
    }

    toastService.ShowError(
        'You need Super Administrator privileges to access this section',
        'Access Denied'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ Admin or higher access (Admin + SuperAdmin)
export const adminGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const roleService = inject(RoleService);
    const router = inject(Router);
    const toastService = inject(ToastService);

    if (!authService.isAuthenticated()) {
        router.navigate(['/auth/login']);
        return false;
    }

    if (roleService.isAdminOrHigher()) {
        return true;
    }

    toastService.ShowError(
        'You need Administrator privileges to access this section',
        'Access Denied'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ User management access
export const userManagementGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const roleService = inject(RoleService);
    const router = inject(Router);
    const toastService = inject(ToastService);

    if (!authService.isAuthenticated()) {
        router.navigate(['/auth/login']);
        return false;
    }

    if (roleService.CanManageUsers()) {
        return true;
    }

    toastService.ShowError(
        'You do not have permission to manage users',
        'Access Denied'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ Reports access
export const reportsGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const roleService = inject(RoleService);
    const router = inject(Router);
    const toastService = inject(ToastService);

    if (!authService.isAuthenticated()) {
        router.navigate(['/auth/login']);
        return false;
    }

    if (roleService.CanViewReports()) {
        return true;
    }

    toastService.ShowError(
        'You do not have permission to view reports',
        'Access Denied'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ System settings access
export const systemSettingsGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const roleService = inject(RoleService);
    const router = inject(Router);
    const toastService = inject(ToastService);

    if (!authService.isAuthenticated()) {
        router.navigate(['/auth/login']);
        return false;
    }

    if (roleService.CanManageSystem()) {
        return true;
    }

    toastService.ShowError(
        'You do not have permission to access system settings',
        'Access Denied'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ Generic permission guard factory
export const createPermissionGuard = (resource: string, action: PermissionAction): CanActivateFn => {
    return () => {
        const authService = inject(AuthService);
        const roleService = inject(RoleService);
        const router = inject(Router);
        const toastService = inject(ToastService);

        if (!authService.isAuthenticated()) {
            router.navigate(['/auth/login']);
            return false;
        }

        if (roleService.HasPermission(resource, action)) {
            return true;
        }

        toastService.ShowError(
            `You do not have permission to ${action} ${resource}`,
            'Access Denied'
        );
        router.navigate(['/dashboard']);
        return false;
    };
};

// ✅ Role-specific guards
export const createRoleGuard = (requiredRole: UserRole): CanActivateFn => {
    return () => {
        const authService = inject(AuthService);
        const roleService = inject(RoleService);
        const router = inject(Router);
        const toastService = inject(ToastService);

        if (!authService.isAuthenticated()) {
            router.navigate(['/auth/login']);
            return false;
        }

        const currentRole = roleService.userRole();
        const requiredLevel = roleService.GetRoleLevel(requiredRole);
        const currentLevel = roleService.GetRoleLevel(currentRole);

        if (currentLevel >= requiredLevel) {
            return true;
        }

        const requiredRoleDisplay = roleService.GetRoleDisplayName(requiredRole);
        toastService.ShowError(
            `You need ${requiredRoleDisplay} role or higher to access this section`,
            'Access Denied'
        );
        router.navigate(['/dashboard']);
        return false;
    };
};

// ✅ Pre-configured role guards
export const requireSuperAdmin = createRoleGuard('SuperAdmin');
export const requireAdmin = createRoleGuard('Admin');
export const requireUser = createRoleGuard('User');

// ✅ Pre-configured permission guards
export const canCreateUsers = createPermissionGuard('users', 'create');
export const canUpdateUsers = createPermissionGuard('users', 'update');
export const canDeleteUsers = createPermissionGuard('users', 'delete');
export const canViewReports = createPermissionGuard('reports', 'read');
export const canCreateReports = createPermissionGuard('reports', 'create');
export const canManageSystem = createPermissionGuard('system', 'manage'); 