// ✅ Jarabesoft Standard: PascalCase file naming, English comments
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal, OnInit, AfterViewInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '@app/core/services/auth.service';
import { RoleService } from '@app/core/services/role.service';
import { SidebarService } from '@app/core/services/sidebar.service';

// ✅ Interface for folder structure
interface SidebarFolder {
    id: string;
    name: string;
    icon: string;
    expanded: boolean;
    items: SidebarItem[];
    requiredPermission?: string;
    minRole?: 'User' | 'Moderator' | 'Admin' | 'SuperAdmin';
}

interface SidebarItem {
    id: string;
    name: string;
    icon: string;
    route: string;
    requiredPermission?: string;
    minRole?: 'User' | 'Moderator' | 'Admin' | 'SuperAdmin';
    badge?: string;
    badgeColor?: string;
}

@Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, RouterLink, RouterLinkActive],
    templateUrl: './sidebar.component.html',
    styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent implements AfterViewInit {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly authService = inject(AuthService);
    protected readonly roleService = inject(RoleService); // ✅ Protected for template access
    private readonly sidebarService = inject(SidebarService);
    private readonly router = inject(Router);

    // ✅ Signals for reactive state - Using shared service
    protected readonly isCollapsed = this.sidebarService.isCollapsed;
    protected readonly isMobileMenuOpen = this.sidebarService.isMobileMenuOpen;
    protected readonly currentUser = this.authService.currentUser;
    protected readonly userRole = this.authService.userRole;
    protected readonly userFullName = this.authService.userFullName;

    // ✅ Role-based computed properties
    protected readonly isSuperAdmin = this.authService.isSuperAdmin;
    protected readonly isAdmin = this.authService.isAdmin;
    protected readonly isAdminOrHigher = this.authService.isAdminOrHigher;
    protected readonly canManageUsers = computed(() => this.roleService.CanManageUsers());
    protected readonly canViewReports = computed(() => this.roleService.CanViewReports());
    protected readonly canManageSystem = computed(() => this.roleService.CanManageSystem());

    // ✅ Sidebar folders with role-based access
    protected readonly sidebarFolders = signal<SidebarFolder[]>([
        {
            id: 'dashboard',
            name: 'Dashboard',
            icon: 'bi-house-door',
            expanded: true,
            items: [
                {
                    id: 'home',
                    name: 'Inicio',
                    icon: 'bi-speedometer2',
                    route: '/dashboard'
                },
                {
                    id: 'new-case',
                    name: 'Plantilla de Tarea',
                    icon: 'bi-file-earmark-plus',
                    route: '/dashboard/task-template', 
                },
                {
                    id: 'new-case',
                    name: 'Tabla de seguimiento',
                    icon: 'bi-table',
                    route: '/dashboard/tracking-board-page', 
                }
            ]
        },
        {
            id: 'administration',
            name: 'Gestión de Usuarios',
            icon: 'bi-people',
            expanded: false,
            minRole: 'Admin',
            items: [
                {
                    id: 'users-list',
                    name: 'Lista de Usuarios',
                    icon: 'bi-person-lines-fill',
                    route: '/users',
                    minRole: 'Admin'
                },
                {
                    id: 'users-create',
                    name: 'Crear Usuario',
                    icon: 'bi-person-plus',
                    route: '/users/create',
                    minRole: 'Admin'
                },
                {
                    id: 'roles-permissions',
                    name: 'Roles y Permisos',
                    icon: 'bi-shield-check',
                    route: '/users/roles',
                    minRole: 'SuperAdmin'
                }
            ]
        }
        // ⚠️ Commented out - Not currently in use
        // {
        //     id: 'settings',
        //     name: 'Configuración',
        //     icon: 'bi-gear',
        //     expanded: false,
        //     items: [
        //         {
        //             id: 'profile',
        //             name: 'Mi Perfil',
        //             icon: 'bi-person-circle',
        //             route: '/settings/profile'
        //         },
        //         {
        //             id: 'system-config',
        //             name: 'Sistema',
        //             icon: 'bi-sliders',
        //             route: '/settings/system',
        //             minRole: 'Admin'
        //         },
        //         {
        //             id: 'security',
        //             name: 'Seguridad',
        //             icon: 'bi-lock',
        //             route: '/settings/security',
        //             minRole: 'Admin'
        //         }
        //     ]
        // },
        // {
        //     id: 'reports',
        //     name: 'Reportes',
        //     icon: 'bi-bar-chart',
        //     expanded: false,
        //     minRole: 'Moderator',
        //     items: [
        //         {
        //             id: 'analytics',
        //             name: 'Analíticas',
        //             icon: 'bi-graph-up-arrow',
        //             route: '/reports/analytics',
        //             minRole: 'Moderator'
        //         },
        //         {
        //             id: 'system-logs',
        //             name: 'Logs del Sistema',
        //             icon: 'bi-file-text',
        //             route: '/reports/logs',
        //             minRole: 'Admin'
        //         },
        //         {
        //             id: 'audit',
        //             name: 'Auditoría',
        //             icon: 'bi-shield-exclamation',
        //             route: '/reports/audit',
        //             minRole: 'SuperAdmin',
        //             badge: 'Pro',
        //             badgeColor: 'warning'
        //         }
        //     ]
        // },
        // {
        //     id: 'tools',
        //     name: 'Herramientas',
        //     icon: 'bi-tools',
        //     expanded: false,
        //     minRole: 'Admin',
        //     items: [
        //         {
        //             id: 'api-docs',
        //             name: 'Documentación API',
        //             icon: 'bi-code-square',
        //             route: '/tools/api-docs',
        //             minRole: 'Admin'
        //         },
        //         {
        //             id: 'backups',
        //             name: 'Respaldos',
        //             icon: 'bi-cloud-download',
        //             route: '/tools/backups',
        //             minRole: 'SuperAdmin'
        //         }
        //     ]
        // }
    ]);

    // ✅ Filtered folders based on user permissions - Jarabesoft Standard: Explicit typing
    protected readonly visibleFolders = computed(() => {
        return this.sidebarFolders().filter((folder: SidebarFolder) => 
            this.HasAccess(folder.minRole)
        ).map((folder: SidebarFolder) => ({
            ...folder,
            items: folder.items.filter((item: SidebarItem) => this.HasAccess(item.minRole))
        }));
    });

    // ✅ Jarabesoft Standard: PascalCase methods with descriptive names
    protected ToggleSidebar(): void {
        this.sidebarService.ToggleSidebar();
    }

    protected CloseMobileMenu(): void {
        this.sidebarService.CloseMobileMenu();
    }

    protected ToggleFolder(folderId: string): void {
        this.sidebarFolders.update((folders: SidebarFolder[]) => 
            folders.map((folder: SidebarFolder) => 
                folder.id === folderId 
                    ? { ...folder, expanded: !folder.expanded }
                    : folder
            )
        );
    }

    protected NavigateTo(route: string): void {
        this.router.navigate([route]);
    }

    protected IsRouteActive(route: string): boolean {
        return this.router.url === route || this.router.url.startsWith(route + '/');
    }

    private HasAccess(minRole?: 'User' | 'Moderator' | 'Admin' | 'SuperAdmin'): boolean {
        if (!minRole) return true;

        const currentRole = this.userRole();
        
        // Map legal system roles to generic roles
        const roleMapping: { [key: string]: number } = {
            'Socio': 100,                           // SuperAdmin
            'Gerente': 90,                          // Admin
            'Administración y tesorería': 80,       // Admin
            'Abogado': 70,                          // Moderator
            'Auxiliar jurídico': 40,                // User
            'Usuario invitado': 10                  // User
        };

        const genericRoleMapping: { [key: string]: number } = {
            'SuperAdmin': 100,
            'Admin': 90,
            'Moderator': 70,
            'User': 40
        };

        const currentRoleLevel = roleMapping[currentRole] || 0;
        const requiredRoleLevel = genericRoleMapping[minRole] || 0;

        return currentRoleLevel >= requiredRoleLevel;
    }

    protected GetBadgeClasses(badgeColor?: string): string {
        const baseClasses = 'badge text-uppercase fw-bold';
        switch (badgeColor) {
            case 'primary': return `${baseClasses} bg-primary`;
            case 'secondary': return `${baseClasses} bg-secondary`;
            case 'success': return `${baseClasses} bg-success`;
            case 'warning': return `${baseClasses} bg-warning text-dark`;
            case 'danger': return `${baseClasses} bg-danger`;
            case 'info': return `${baseClasses} bg-info`;
            default: return `${baseClasses} bg-primary`;
        }
    }

    // ✅ User action methods removed - Available only in navbar dropdown for desktop
    
    // ✅ Angular Lifecycle - Jarabesoft Standard
    ngAfterViewInit(): void {
        // Inicializar tooltips de Bootstrap para el sidebar colapsado
        this.InitializeTooltips();
    }

    // ✅ Initialize Bootstrap tooltips - Jarabesoft Standard
    private InitializeTooltips(): void {
        setTimeout(() => {
            // Solo si Bootstrap está disponible
            if (typeof (window as any).bootstrap !== 'undefined') {
                const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
                tooltipTriggerList.forEach(tooltipTriggerEl => {
                    new (window as any).bootstrap.Tooltip(tooltipTriggerEl);
                });
            }
        }, 100);
    }
}