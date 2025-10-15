// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { computed, Injectable, signal, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PermissionAction, RoleConfiguration, User, UserPermission, UserRole } from '../models/user.model';
import { ApiService } from './api.service';
import { ApiResponse } from '../models/api-response.model';

// ✅ Role interface from backend
export interface Role {
    id: number;
    name: string;
    description?: string;
    accessLevel: number;
    isActive: boolean;
}

@Injectable({
    providedIn: 'root'
})
export class RoleService {
    // ✅ Dependency Injection
    private readonly apiService = inject(ApiService);
    
    // ✅ Jarabesoft Standard: camelCase variables, descriptive names
    private readonly currentUser = signal<User | null>(null);

    // ✅ Role configurations with detailed permissions
    private readonly roleConfigurations: RoleConfiguration[] = [
        {
            name: 'Socio',
            displayName: 'Socio',
            level: 100,
            color: 'danger',
            icon: 'bi-shield-fill-exclamation',
            permissions: [
                { resource: 'users', actions: ['create', 'read', 'update', 'delete', 'manage'] },
                { resource: 'roles', actions: ['create', 'read', 'update', 'delete', 'manage'] },
                { resource: 'system', actions: ['create', 'read', 'update', 'delete', 'manage'] },
                { resource: 'reports', actions: ['create', 'read', 'update', 'delete', 'manage'] },
                { resource: 'settings', actions: ['create', 'read', 'update', 'delete', 'manage'] },
                { resource: 'audit', actions: ['create', 'read', 'update', 'delete', 'manage'] }
            ]
        },
        {
            name: 'Gerente',
            displayName: 'Gerente',
            level: 90,
            color: 'warning',
            icon: 'bi-briefcase-fill',
            permissions: [
                { resource: 'users', actions: ['read', 'update'] },
                { resource: 'reports', actions: ['create', 'read', 'update'] },
                { resource: 'settings', actions: ['read', 'update'] }
            ]
        },
        {
            name: 'Abogado',
            displayName: 'Abogado',
            level: 70,
            color: 'success',
            icon: 'bi-balance-scale',
            permissions: [
                { resource: 'reports', actions: ['create', 'read', 'update'] },
                { resource: 'cases', actions: ['create', 'read', 'update'] },
                { resource: 'documents', actions: ['create', 'read', 'update'] }
            ]
        },
        {
            name: 'Auxiliar jurídico',
            displayName: 'Auxiliar jurídico',
            level: 40,
            color: 'primary',
            icon: 'bi-people-fill',
            permissions: [
                { resource: 'profile', actions: ['read', 'update'] },
                { resource: 'reports', actions: ['read'] },
                { resource: 'documents', actions: ['read', 'update'] },
                { resource: 'tasks', actions: ['read', 'update'] }
            ]
        },
        {
            name: 'Administración y tesorería',
            displayName: 'Administración y tesorería',
            level: 80,
            color: 'info',
            icon: 'bi-cash-coin',
            permissions: [
                { resource: 'payments', actions: ['create', 'read', 'update', 'delete'] },
                { resource: 'billing', actions: ['create', 'read', 'update', 'delete'] },
                { resource: 'reports', actions: ['read', 'update'] },
                { resource: 'projects', actions: ['read', 'update'] }
            ]
        },
        {
            name: 'Usuario invitado',
            displayName: 'Usuario invitado',
            level: 10,
            color: 'secondary',
            icon: 'bi-person',
            permissions: [
                { resource: 'profile', actions: ['read'] },
                { resource: 'reports', actions: ['read'] }
            ]
        }
    ];

    // ✅ Public readonly signals - Angular 19 best practice
    public readonly userRole = computed(() => this.currentUser()?.role || 'Usuario invitado');
    public readonly userPermissions = computed(() => this.currentUser()?.permissions || []);
    public readonly roleLevel = computed(() => this.GetRoleLevel(this.userRole()));

    // ✅ Jarabesoft Standard: Boolean predicates with descriptive names
    public readonly isSuperAdmin = computed(() => this.userRole() === 'Socio');
    public readonly isAdmin = computed(() => this.userRole() === 'Gerente');
    public readonly isUser = computed(() => ['Abogado', 'Auxiliar jurídico', 'Administración y tesorería', 'Usuario invitado'].includes(this.userRole()));
    public readonly isAdminOrHigher = computed(() => this.roleLevel() >= 90);
    public readonly isSuperAdminOnly = computed(() => this.roleLevel() >= 100);

    // ✅ Jarabesoft Standard: PascalCase public methods with action names

    /**
     * Get all roles from backend
     * @returns Observable<Role[]> - Array of active roles from database
     */
    public GetAllRoles(): Observable<Role[]> {
        return this.apiService.Get<Role[]>('roles').pipe(
            map((response: ApiResponse<Role[]>) => {
                const roles = response.data || [];
                // Filter only active roles
                return roles.filter((role: Role) => role.isActive);
            })
        );
    }

    public SetCurrentUser(user: User | null): void {
        this.currentUser.set(user);
    }

    public GetRoleConfiguration(role: UserRole): RoleConfiguration | undefined {
        return this.roleConfigurations.find(config => config.name === role);
    }

    public GetAllRoleConfigurations(): RoleConfiguration[] {
        return [...this.roleConfigurations];
    }

    public GetRoleLevel(role: UserRole): number {
        const config = this.GetRoleConfiguration(role);
        return config?.level || 0;
    }

    public GetRoleDisplayName(role: UserRole): string {
        const config = this.GetRoleConfiguration(role);
        return config?.displayName || role;
    }

    public GetRoleColor(role: UserRole): string {
        const config = this.GetRoleConfiguration(role);
        return config?.color || 'secondary';
    }

    public GetRoleIcon(role: UserRole): string {
        const config = this.GetRoleConfiguration(role);
        return config?.icon || 'bi-person';
    }

    public HasPermission(resource: string, action: PermissionAction): boolean {
        const userPermissions = this.userPermissions();
        const resourcePermission = userPermissions.find(p => p.resource === resource);

        if (!resourcePermission) {
            return false;
        }

        return resourcePermission.actions.includes(action) ||
            resourcePermission.actions.includes('manage');
    }

    public HasAnyPermission(resource: string, actions: PermissionAction[]): boolean {
        return actions.some(action => this.HasPermission(resource, action));
    }

    public HasAllPermissions(resource: string, actions: PermissionAction[]): boolean {
        return actions.every(action => this.HasPermission(resource, action));
    }

    public CanAccessResource(resource: string): boolean {
        return this.HasAnyPermission(resource, ['read', 'manage']);
    }

    public CanManageUsers(): boolean {
        return this.HasAnyPermission('users', ['create', 'update', 'delete', 'manage']);
    }

    public CanViewReports(): boolean {
        return this.HasPermission('reports', 'read');
    }

    public CanManageSystem(): boolean {
        return this.HasPermission('system', 'manage');
    }

    public CanAccessAuditLogs(): boolean {
        return this.HasPermission('audit', 'read');
    }

    public IsHigherRoleThan(otherRole: UserRole): boolean {
        const currentLevel = this.roleLevel();
        const otherLevel = this.GetRoleLevel(otherRole);
        return currentLevel > otherLevel;
    }

    public CanManageRole(targetRole: UserRole): boolean {
        // Socio puede administrar a todos
        if (this.isSuperAdmin()) {
            return true;
        }

        // Gerente puede administrar roles de menor nivel
        if (this.isAdmin()) {
            return ['Abogado', 'Auxiliar jurídico', 'Administración y tesorería', 'Usuario invitado'].includes(targetRole);
        }

        // Otros roles no pueden administrar
        return false;
    }

    // ✅ Jarabesoft Standard: Encapsulated predicates for reusable logic
    private readonly HasResourcePermissionPredicate = (resource: string) => {
        const userPermissions = this.userPermissions();
        return userPermissions.some(permission => permission.resource === resource);
    };

    public GetUserPermissionsByResource(resource: string): PermissionAction[] {
        const userPermissions = this.userPermissions();
        const resourcePermission = userPermissions.find(p => p.resource === resource);
        return resourcePermission?.actions || [];
    }

    public GetAvailableResources(): string[] {
        const userPermissions = this.userPermissions();
        return userPermissions.map(permission => permission.resource);
    }

    // ✅ Utility methods for UI components
    public GetRolesBelowCurrent(): UserRole[] {
        const currentLevel = this.roleLevel();
        return this.roleConfigurations
            .filter(config => config.level < currentLevel)
            .map(config => config.name);
    }

    public GetRoleBadgeClass(role: UserRole): string {
        const color = this.GetRoleColor(role);
        return `badge bg-${color}`;
    }

    public FormatPermissionsForDisplay(permissions: UserPermission[]): string {
        return permissions
            .map(p => `${p.resource}: ${p.actions.join(', ')}`)
            .join(' | ');
    }
} 