// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { computed, Injectable, signal } from '@angular/core';
import { PermissionAction, RoleConfiguration, User, UserPermission, UserRole } from '../models/user.model';

@Injectable({
    providedIn: 'root'
})
export class RoleService {
    // ✅ Jarabesoft Standard: camelCase variables, descriptive names
    private readonly currentUser = signal<User | null>(null);

    // ✅ Role configurations with detailed permissions
    private readonly roleConfigurations: RoleConfiguration[] = [
        {
            name: 'SuperAdmin',
            displayName: 'Super Administrator',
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
            name: 'Admin',
            displayName: 'Administrator',
            level: 50,
            color: 'warning',
            icon: 'bi-shield-fill-check',
            permissions: [
                { resource: 'users', actions: ['create', 'read', 'update', 'delete'] },
                { resource: 'reports', actions: ['create', 'read', 'update'] },
                { resource: 'settings', actions: ['read', 'update'] },
                { resource: 'audit', actions: ['read'] }
            ]
        },
        {
            name: 'User',
            displayName: 'Standard User',
            level: 10,
            color: 'primary',
            icon: 'bi-person-fill',
            permissions: [
                { resource: 'profile', actions: ['read', 'update'] },
                { resource: 'reports', actions: ['read'] }
            ]
        }
    ];

    // ✅ Public readonly signals - Angular 19 best practice
    public readonly userRole = computed(() => this.currentUser()?.role || 'User');
    public readonly userPermissions = computed(() => this.currentUser()?.permissions || []);
    public readonly roleLevel = computed(() => this.GetRoleLevel(this.userRole()));

    // ✅ Jarabesoft Standard: Boolean predicates with descriptive names
    public readonly isSuperAdmin = computed(() => this.userRole() === 'SuperAdmin');
    public readonly isAdmin = computed(() => this.userRole() === 'Admin');
    public readonly isUser = computed(() => this.userRole() === 'User');
    public readonly isAdminOrHigher = computed(() => this.roleLevel() >= 50);
    public readonly isSuperAdminOnly = computed(() => this.roleLevel() >= 100);

    // ✅ Jarabesoft Standard: PascalCase public methods with action names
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
        // SuperAdmin can manage anyone
        if (this.isSuperAdmin()) {
            return true;
        }

        // Admin can manage Users but not other Admins or SuperAdmins
        if (this.isAdmin()) {
            return targetRole === 'User';
        }

        // Users cannot manage anyone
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