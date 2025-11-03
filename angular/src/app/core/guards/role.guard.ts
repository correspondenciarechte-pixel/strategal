// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionAction, UserRole } from '../models/user.model';
import { AuthService } from '../services/auth.service';
import { RoleService } from '../services/role.service';
import { ToastService } from '../services/toast.service';

// ✅ Functional Guards - Angular 19 best practice

// ✅ Socio only access
export const SocioGuard: CanActivateFn = () => {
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
        'Necesitas privilegios de Socio para acceder a esta sección',
        'Acceso Denegado'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ Gerente or higher access (Gerente + Socio)
export const GerenteGuard: CanActivateFn = () => {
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
        'Necesitas privilegios de Gerente o superior para acceder a esta sección',
        'Acceso Denegado'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ User management access
export const UserManagementGuard: CanActivateFn = () => {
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
        'No tienes permisos para gestionar usuarios',
        'Acceso Denegado'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ Reports access
export const ReportsGuard: CanActivateFn = () => {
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
        'No tienes permisos para ver reportes',
        'Acceso Denegado'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ System settings access
export const SystemSettingsGuard: CanActivateFn = () => {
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
        'No tienes permisos para acceder a la configuración del sistema',
        'Acceso Denegado'
    );
    router.navigate(['/dashboard']);
    return false;
};

// ✅ Generic permission guard factory
export const CreatePermissionGuard = (resource: string, action: PermissionAction): CanActivateFn => {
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
            `No tienes permisos para ${action} ${resource}`,
            'Acceso Denegado'
        );
        router.navigate(['/dashboard']);
        return false;
    };
};

// ✅ Role-specific guards
export const CreateRoleGuard = (requiredRole: UserRole): CanActivateFn => {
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
            `Necesitas el rol ${requiredRoleDisplay} o superior para acceder a esta sección`,
            'Acceso Denegado'
        );
        router.navigate(['/dashboard']);
        return false;
    };
};

// ✅ Pre-configured role guards
export const requireSocio = CreateRoleGuard('Socio');
export const requireGerente = CreateRoleGuard('Gerente');
export const requireAbogado = CreateRoleGuard('Abogado');
export const requireAuxiliarJuridico = CreateRoleGuard('Auxiliar jurídico');
export const requireAdministracionTesoreria = CreateRoleGuard('Administración y tesorería');
export const requireUsuarioInvitado = CreateRoleGuard('Usuario invitado');

// ✅ Pre-configured permission guards
export const canCreateUsers = CreatePermissionGuard('users', 'create');
export const canUpdateUsers = CreatePermissionGuard('users', 'update');
export const canDeleteUsers = CreatePermissionGuard('users', 'delete');
export const canViewReports = CreatePermissionGuard('reports', 'read');
export const canCreateReports = CreatePermissionGuard('reports', 'create');
export const canManageSystem = CreatePermissionGuard('system', 'manage'); 