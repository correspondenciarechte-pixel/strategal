import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal, OnInit, AfterViewInit } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, forkJoin } from 'rxjs';
import { AuthService } from '@app/core/services/auth.service';
import { RoleService } from '@app/core/services/role.service';
import { SidebarService } from '@app/core/services/sidebar.service';
import { CaseFileService, SubjectSummary } from '@app/core/services/case-file.service';
import { SubWorkflowService, SubWorkflowTableSummary } from '@app/core/services/sub-workflow.service';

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
    queryParams?: Record<string, any>;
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
export class SidebarComponent implements OnInit, AfterViewInit {
    private readonly authService = inject(AuthService);
    protected readonly roleService = inject(RoleService);
    private readonly sidebarService = inject(SidebarService);
    private readonly router = inject(Router);
    private readonly caseFileService = inject(CaseFileService);
    private readonly subWorkflowService = inject(SubWorkflowService);
    
    protected readonly isLoadingSubjects = signal<boolean>(false);

    protected readonly isCollapsed = this.sidebarService.isCollapsed;
    protected readonly isMobileMenuOpen = this.sidebarService.isMobileMenuOpen;
    protected readonly currentUser = this.authService.currentUser;
    protected readonly userRole = this.authService.userRole;
    protected readonly userFullName = this.authService.userFullName;
    protected readonly isSuperAdmin = this.authService.isSuperAdmin;
    protected readonly isAdmin = this.authService.isAdmin;
    protected readonly isAdminOrHigher = this.authService.isAdminOrHigher;
    protected readonly canManageUsers = computed(() => this.roleService.CanManageUsers());
    protected readonly canViewReports = computed(() => this.roleService.CanViewReports());
    protected readonly canManageSystem = computed(() => this.roleService.CanManageSystem());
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
                    id: 'clients',
                    name: 'Clientes',
                    icon: 'bi-people',
                    route: '/clients'
                },
                {   
                    id: 'tareas',
                    name: 'Tareas',
                    icon: 'bi-list-check',
                    route: '/tasks'
                },
                {
                    id: 'avisos',
                    name: 'Avisos',
                    icon: 'bi-bell',
                    route: '/notifications'
                }
            ]
        },
        {
            id: 'administration',
            name: 'Gestión de sistema',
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
                    id: 'rooms-config',
                    name: 'Salas',
                    icon: 'bi-tools', 
                    route: '/configuraciones/salas', 
                    minRole: 'Moderator'
                },
                {
                    id: 'notifications-scheduled',
                    name: 'Avisos Programados',
                    icon: 'bi bi-calendar-check',
                    route: '/scheduled-notifications', 
                },
            ]
        },
        {
            id: 'Expedientes',
            name: 'Expedientes',
            icon: 'bi-file-earmark-text',
            expanded: true,
            items: [
                {
                    id: 'Expedientes',
                    name: 'Todos los expedientes',
                    icon: 'bi-journal-text',
                    route: '/expedientes'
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

    protected readonly visibleFolders = computed(() => {
        return this.sidebarFolders().filter((folder: SidebarFolder) => 
            this.HasAccess(folder.minRole)
        ).map((folder: SidebarFolder) => ({
            ...folder,
            items: folder.items.filter((item: SidebarItem) => this.HasAccess(item.minRole))
        }));
    });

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

    protected NavigateTo(route: string, queryParams?: Record<string, any>): void {
        if (queryParams) {
            this.router.navigate([route], { queryParams });
        } else {
            this.router.navigate([route]);
        }
    }

    protected OnItemClick(item: SidebarItem, event: Event): void {
        if (item.queryParams) {
            event.preventDefault();
            this.NavigateTo(item.route, item.queryParams);
            this.CloseMobileMenu();
        } else {
            this.CloseMobileMenu();
        }
    }

    protected IsRouteActive(route: string, queryParams?: Record<string, any>): boolean {
        const currentUrl = this.router.url.split('?')[0]; // Obtener la ruta sin query params
        const isRouteMatch = currentUrl === route || currentUrl.startsWith(route + '/');
        
        if (!queryParams || !isRouteMatch) {
            return isRouteMatch;
        }
        
        // Verificar si los query params coinciden
        const currentParams = this.router.parseUrl(this.router.url).queryParams;
        return Object.keys(queryParams).every(key => 
            currentParams[key] && String(currentParams[key]) === String(queryParams[key])
        );
    }

    private HasAccess(minRole?: 'User' | 'Moderator' | 'Admin' | 'SuperAdmin'): boolean {
        if (!minRole) return true;

        const currentRole = this.userRole();
        
        const roleMapping: { [key: string]: number } = {
            'Socio': 100,
            'Gerente': 90,
            'Administración y tesorería': 80,
            'Abogado': 70,
            'Auxiliar jurídico': 40,
            'Usuario invitado': 10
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

    protected GetDisplayName(name: string): string {
        const normalizedName = this.NormalizeSidebarLabels(name);
        return this.AcronymizeUppercasePhrases(normalizedName);
    }

    protected GetFolderDisplayName(folder: SidebarFolder): string {
        const normalizedName = this.NormalizeSidebarLabels(folder.name);
        if (folder.id.startsWith('subject-folder-')) {
            return normalizedName;
        }
        return this.AcronymizeUppercasePhrases(normalizedName);
    }

    private NormalizeSidebarLabels(text: string): string {
        if (!text) {
            return text;
        }

        let normalized = text;
        normalized = normalized.replace(/\bseguimiento\b/gi, 'Seguimiento');
        normalized = normalized.replace(/\binfo\.?\s*expedientes\b/gi, 'Info. expedientes');
        return normalized;
    }

    private GetShortAuthorityName(authorityName: string): string {
        // Ajuste puntual para la autoridad mercantil con nombre largo
        if (authorityName.toUpperCase().includes('CD JUDICIAL ESTATAL') && authorityName.toUpperCase().includes('MERCANTILES')) {
            return 'CJEJM';
        }
        // Mostrar siempre siglas cortas para no desbordar el sidebar
        const acronym = this.GenerateAcronym(authorityName);
        return acronym.length > 0 ? acronym : authorityName.substring(0, 6).toUpperCase();
    }

    private GenerateAcronym(text: string): string {
        const excludeWords = ['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'a', 'al', 'en', 'por', 'para'];

        const words = text
            .split(/[\s\-]+/)
            .map(w => w.trim())
            .filter(w => w.length > 0 && !excludeWords.includes(w.toLowerCase()));

        if (words.length === 0) {
            return text.substring(0, 6).toUpperCase();
        }

        if (words.length === 1) {
            const word = words[0];
            return this.IsAllCapsWord(word) ? word : word.substring(0, 6);
        }

        const acronym = words
            .map(word => word.charAt(0).toUpperCase())
            .join('')
            .substring(0, 6);

        return acronym || text.substring(0, 6).toUpperCase();
    }

    private AcronymizeUppercasePhrases(text: string): string {
        if (!text) {
            return text;
        }

        const segments = text.split(/\s+-\s+/);
        const transformed = segments.map(segment => this.AcronymizeUppercaseWords(segment));
        return transformed.join(' - ');
    }

    private AcronymizeUppercaseWords(text: string): string {
        const tokens = text.match(/[A-Za-z]+|[^A-Za-z]+/g);
        if (!tokens) {
            return text;
        }

        let result = '';
        let groupWords: string[] = [];
        let pendingSeparator = '';

        const flushGroup = (): void => {
            if (groupWords.length === 0) {
                return;
            }

            if (groupWords.length === 1) {
                result += groupWords[0];
            } else {
                const acronym = groupWords
                    .map(word => word.length <= 2 ? word : word.charAt(0))
                    .join('');
                result += acronym;
            }

            groupWords = [];
        };

        for (const token of tokens) {
            if (this.IsWordToken(token)) {
                if (this.IsAllCapsWord(token)) {
                    groupWords.push(token);
                } else {
                    flushGroup();
                    result += pendingSeparator;
                    pendingSeparator = '';
                    result += token;
                }
                continue;
            }

            if (groupWords.length > 0) {
                if (this.IsSpaceOnly(token)) {
                    pendingSeparator += token;
                } else {
                    flushGroup();
                    result += pendingSeparator;
                    pendingSeparator = '';
                    result += token;
                }
            } else {
                result += token;
            }
        }

        flushGroup();
        result += pendingSeparator;

        return result;
    }

    private IsWordToken(token: string): boolean {
        return /^[A-Za-z]+$/.test(token);
    }

    private IsAllCapsWord(word: string): boolean {
        return word === word.toUpperCase() && word !== word.toLowerCase();
    }

    private IsSpaceOnly(token: string): boolean {
        return /^\s+$/.test(token);
    }

    ngOnInit(): void {
        this.LoadSubjectsAndTables();
    }

    ngAfterViewInit(): void {
        this.InitializeTooltips();
    }

    private LoadSubjectsAndTables(): void {
        this.isLoadingSubjects.set(true);
        this.caseFileService.GetSubjectsAndAuthoritiesSummaryAll().subscribe({
            next: (response) => {
                if (response.success && response.data) {
                    const subjects = response.data;
                    this.LoadTablesForSubjects(subjects);
                } else {
                    this.isLoadingSubjects.set(false);
                }
            },
            error: (error) => {
                console.error('Error cargando materias:', error);
                this.isLoadingSubjects.set(false);
            }
        });
    }

    private async LoadTablesForSubjects(subjects: SubjectSummary[]): Promise<void> {
        try {
            const tableObservables = subjects.map(subject => 
                this.subWorkflowService.GetTables({ subjectId: subject.id })
            );

            const responses = await firstValueFrom(forkJoin(tableObservables));

            const subjectFolders: SidebarFolder[] = subjects.map((subject, index) => {
                const tablesResponse = responses[index];
                const tables: SubWorkflowTableSummary[] = 
                    tablesResponse?.success && tablesResponse?.data ? tablesResponse.data : [];

                const principalItem: SidebarItem = {
                    id: `subject-${subject.id}`,
                    name: 'Principal',
                    icon: 'bi-folder',
                    route: `/subject/${subject.id}`
                };

                const infoItems: SidebarItem[] = [];
                const trackingItems: SidebarItem[] = [];
                const subWorkflowItems: SidebarItem[] = [];

                // Agregar rutas estáticas de "Información de Expedientes" y "Seguimiento de Expedientes" para cada autoridad
                (subject.authorities || []).forEach((authority) => {
                    const shortName = this.GetShortAuthorityName(authority.name);
                    const normName = (authority.name || '').toUpperCase();
                    const isMercantil = normName.includes('CD JUDICIAL ESTATAL') && normName.includes('JUICIOS MERCANTILES');
                    const mercantilLabel = 'CD JE MERCANTILES';
                    const displayInfo = isMercantil ? `${mercantilLabel} - Info` : `Info. Expedientes - ${shortName}`;
                    const displayTracking = isMercantil ? `${mercantilLabel} - Seguimiento` : `Seguimiento - ${shortName}`;
                    
                    // Información de Expedientes
                    infoItems.push({
                        id: `info-${subject.id}-${authority.id}`,
                        name: displayInfo,
                        icon: 'bi-file-earmark-text',
                        route: `/subject/${subject.id}/authority/${authority.id}/cases`,
                        queryParams: {
                            authorityId: authority.id,
                            authorityName: authority.name,
                            subjectName: subject.name
                        }
                    });

                    // Seguimiento de Expedientes
                    trackingItems.push({
                        id: `tracking-${subject.id}-${authority.id}`,
                        name: displayTracking,
                        icon: 'bi-calendar-check',
                        route: `/subject/${subject.id}/authority/${authority.id}/tracking`,
                        queryParams: {
                            authorityId: authority.id,
                            authorityName: authority.name,
                            subjectName: subject.name
                        }
                    });
                });

                // Agregar las tablas de sub-workflow
                tables.forEach((table) => {
                    subWorkflowItems.push({
                        id: `table-${table.id}`,
                        name: table.tableName || 'Tabla sin nombre',
                        icon: 'bi-table',
                        route: '/sub-workflow',
                        queryParams: {
                            subjectId: subject.id,
                            tableId: table.id,
                            tableName: table.tableName,
                            subjectName: subject.name
                        }
                    });
                });

                return {
                    id: `subject-folder-${subject.id}`,
                    name: subject.name,
                    icon: 'bi-book',
                    expanded: false,
                    items: [
                        principalItem,
                        ...infoItems,
                        ...trackingItems,
                        ...subWorkflowItems
                    ]
                };
            });

            // Agregar las materias a los folders existentes
            this.sidebarFolders.update((folders) => {
                // Eliminar folders de materias antiguos si existen
                const filteredFolders = folders.filter(f => !f.id.startsWith('subject-folder-'));
                // Insertar las materias después de "Expedientes"
                const expedientesIndex = filteredFolders.findIndex(f => f.id === 'Expedientes');
                if (expedientesIndex >= 0) {
                    filteredFolders.splice(expedientesIndex + 1, 0, ...subjectFolders);
                } else {
                    filteredFolders.push(...subjectFolders);
                }
                return filteredFolders;
            });

            this.isLoadingSubjects.set(false);
        } catch (error) {
            console.error('Error cargando tablas:', error);
            this.isLoadingSubjects.set(false);
        }
    }

    private InitializeTooltips(): void {
        setTimeout(() => {
            if (typeof (window as any).bootstrap !== 'undefined') {
                const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
                tooltipTriggerList.forEach(tooltipTriggerEl => {
                    new (window as any).bootstrap.Tooltip(tooltipTriggerEl);
                });
            }
        }, 100);
    }
}
