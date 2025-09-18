import { CommonModule, TitleCasePipe } from '@angular/common';
import { Component, computed, inject, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';
import { RoleService } from '@app/core/services/role.service';
import { ToastService } from '@app/core/services/toast.service';
import { RoleBadgeComponent } from '@app/shared/components/role-badge/role-badge.component';
import { TaskService } from '@app/core/services/task.service';
import { Task } from '@app/core/models/task.model';
import { TaskListComponent } from '../task/task-list/task-list.component';

@Component({
    selector: 'app-dashboard',
    imports: [CommonModule, RoleBadgeComponent, TitleCasePipe, TaskListComponent, RouterModule],
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly authService = inject(AuthService);
    private readonly roleService = inject(RoleService);
    private readonly toastService = inject(ToastService);
    private readonly taskService = inject(TaskService);
    private readonly router = inject(Router);

    protected recentTasks: Task[] = [];
    protected isLoadingTasks: boolean = true;    

    // ✅ Signals for reactive state
    protected readonly currentUser = this.authService.currentUser;
    protected readonly userFullName = this.authService.userFullName;
    protected readonly isEmailVerified = this.authService.isEmailVerified;
    protected readonly userRole = this.authService.userRole;
    protected readonly userRoleDisplay = this.authService.userRoleDisplay;

    // ✅ Role-based computed properties
    protected readonly isSuperAdmin = this.authService.isSuperAdmin;
    protected readonly isAdmin = this.authService.isAdmin;
    protected readonly isAdminOrHigher = this.authService.isAdminOrHigher;
    protected readonly canManageUsers = computed(() => this.roleService.CanManageUsers());
    protected readonly canViewReports = computed(() => this.roleService.CanViewReports());
    protected readonly canManageSystem = computed(() => this.roleService.CanManageSystem());
    protected readonly canAccessAuditLogs = computed(() => this.roleService.CanAccessAuditLogs());

    // ✅ Computed signals for derived values
    protected readonly lastLoginDate = computed(() => {
        // In a real project, this would come from the backend
        return new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    });

    protected readonly memberSince = computed(() => {
        const user = this.currentUser();
        if (!user) return '';

        return new Date(user.createdAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    });

    protected readonly accountStatus = computed(() => {
        const user = this.currentUser();
        if (!user) return { status: 'Inactive', color: 'danger' };

        return user.isActive
            ? { status: 'Active', color: 'success' }
            : { status: 'Inactive', color: 'danger' };
    });

    protected readonly securityLevel = computed(() => {
        const user = this.currentUser();
        if (!user) return { level: 'Low', color: 'danger' };

        if (user.isEmailVerified && user.isActive) {
            return { level: 'High', color: 'success' };
        } else if (user.isEmailVerified || user.isActive) {
            return { level: 'Medium', color: 'warning' };
        }

        return { level: 'Low', color: 'danger' };
    });

    protected readonly availableActions = computed(() => {
        const actions = [];

        // ✅ Role-based action availability
        if (this.canManageUsers()) {
            actions.push({
                title: 'Manage Users',
                description: 'Create, update, and manage user accounts',
                icon: 'bi-people',
                color: 'primary',
                route: '/admin/users'
            });
        }

        if (this.canViewReports()) {
            actions.push({
                title: 'View Reports',
                description: 'Access system and user reports',
                icon: 'bi-graph-up',
                color: 'info',
                route: '/reports'
            });
        }

        if (this.canManageSystem()) {
            actions.push({
                title: 'System Settings',
                description: 'Configure system parameters',
                icon: 'bi-gear',
                color: 'warning',
                route: '/admin/settings'
            });
        }

        if (this.canAccessAuditLogs()) {
            actions.push({
                title: 'Audit Logs',
                description: 'Review system audit trails',
                icon: 'bi-file-earmark-text',
                color: 'secondary',
                route: '/admin/audit'
            });
        }

        // ✅ Always available actions
        actions.push({
            title: 'My Profile',
            description: 'Update your personal information',
            icon: 'bi-person-gear',
            color: 'success',
            route: '/profile'
        });

        return actions;
    });

    protected readonly userPermissions = computed(() => {
        const user = this.currentUser();
        return user?.permissions || [];
    });

    protected readonly roleLevel = computed(() => {
        return this.roleService.roleLevel();
    });

    ngOnInit(): void {
        // Llama a la función para obtener las tareas al iniciar el componente
        this.GetRecentTasks();
      }

    protected GetRecentTasks(): void {
        this.isLoadingTasks = true;
        this.taskService.getMyTasks().subscribe({
            next: (tasks: Task[]) => {
                this.recentTasks = tasks;
                this.isLoadingTasks = false;
            },
            error: (err: any) => {
                console.error('Error fetching tasks', err);
                this.isLoadingTasks = false;
                this.toastService.ShowError('No se pudieron cargar las tareas recientes.');
            }
        });
    }  

    protected GetPriorityColor(priority: string): string {
        switch (priority.toLowerCase()) {
            case 'alta':
                return 'danger';
            case 'media':
                return 'warning';
            case 'baja':
                return 'success';
            default:
                return 'secondary';
        }
    }

    protected GetStatusColor(status: string): string {
        switch (status.toLowerCase()) {
            case 'completada':
                return 'success';
            case 'en_progreso':
                return 'primary';
            case 'pendiente':
                return 'warning';
            case 'cancelada':
                return 'danger';
            default:
                return 'secondary';
        }
    }

    protected GetStatusIcon(status: string): string {
        switch (status.toLowerCase()) {
            case 'completada':
                return 'bi-check-circle';
            case 'en_progreso':
                return 'bi-arrow-clockwise';
            case 'pendiente':
                return 'bi-clock';
            case 'cancelada':
                return 'bi-x-circle';
            default:
                return 'bi-question-circle';
        }
    }

    protected FormatDate(date: Date | string): string {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }

    protected IsOverdue(task: Task): boolean {
        if (!task.dueDate || task.status === 'completed') {
            return false;
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return new Date(task.dueDate) < today;
    }

    // ✅ Jarabesoft Standard: PascalCase methods with descriptive names
    protected TestToastNotifications(): void {
        this.toastService.ShowInfo(
            'This is an informational message',
            'Info Notification'
        );

        setTimeout(() => {
            this.toastService.ShowSuccess(
                'Operation completed successfully!',
                'Success'
            );
        }, 1000);

        setTimeout(() => {
            this.toastService.ShowWarning(
                'Please review your account settings',
                'Warning'
            );
        }, 2000);

        setTimeout(() => {
            this.toastService.ShowError(
                'This is just a test error message',
                'Error Example'
            );
        }, 3000);
    }

    protected UpdateProfile(): void {
        this.toastService.ShowInfo(
            'Updating your profile...',
            'Profile Update'
        );

        setTimeout(() => {
            this.toastService.ShowSuccess(
                'Your profile has been updated successfully',
                'Profile Updated'
            );
        }, 2000);
    }

    protected ChangePassword(): void {
        this.toastService.ShowInfo(
            'Processing password change...',
            'Security Update'
        );

        setTimeout(() => {
            this.toastService.ShowSuccess(
                'Your password has been changed successfully',
                'Password Updated'
            );
        }, 1500);
    }

    protected ExportData(): void {
        this.toastService.ShowInfo(
            'Preparing your data for export...',
            'Data Export'
        );

        setTimeout(() => {
            this.toastService.ShowSuccess(
                'Your data has been exported successfully',
                'Export Complete'
            );
        }, 3000);
    }

    protected ContactSupport(): void {
        this.toastService.ShowInfo(
            'Redirecting to support portal...',
            'Support'
        );
    }

    protected NavigateToAction(route: string): void {
        // Check if user still has permission (in case of real-time permission changes)
        if (route.includes('/admin/') && !this.isAdminOrHigher()) {
            this.toastService.ShowError(
                'You do not have permission to access this section',
                'Access Denied'
            );
            return;
        }

        // In a real application, you would use Router.navigate()
        this.toastService.ShowInfo(
            `Navigating to ${route}...`,
            'Navigation'
        );
    }

    protected ViewUserPermissions(): void {
        const permissions = this.userPermissions();
        if (permissions.length === 0) {
            this.toastService.ShowInfo(
                'No specific permissions assigned',
                'User Permissions'
            );
            return;
        }

        const permissionText = this.roleService.FormatPermissionsForDisplay(permissions);
        this.toastService.ShowInfo(
            permissionText,
            'Your Permissions'
        );
    }

    protected TestRoleBasedFeature(): void {
        const role = this.userRole();
        const level = this.roleLevel();

        if (level >= 100) {
            this.toastService.ShowSuccess(
                'Super Administrator feature activated',
                'Feature Access'
            );
        } else if (level >= 50) {
            this.toastService.ShowInfo(
                'Administrator feature activated',
                'Feature Access'
            );
        } else {
            this.toastService.ShowWarning(
                'User level feature activated',
                'Feature Access'
            );
        }
    }

    protected NavigateToTask(taskId: number): void {
        this.router.navigate(['/tarea', taskId]);
    }
} 