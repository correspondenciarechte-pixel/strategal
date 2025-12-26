import { CommonModule } from '@angular/common';
import { Component, inject, signal, OnInit, DestroyRef } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '@app/core/services/auth.service';
import { UsersService } from '@app/core/services/users.service';
import { User } from '@app/core/models/user.model';

@Component({
    selector: 'app-users-list',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './users-list.component.html',
    styles: [`
        .users-container {
            background: var(--gray-50);
            min-height: calc(100vh - var(--navbar-height));
            padding-bottom: 2rem;
        }

        .page-header {
            background: linear-gradient(120deg, rgba(79, 141, 247, 0.15), rgba(13, 60, 140, 0.05));
            padding: 2rem;
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-sm);
            border-left: 4px solid var(--primary-500);
            border: 1px solid var(--gray-200);
        }

        .user-avatar {
            font-size: 2rem;
            color: var(--primary-500);
        }

        .badge {
            font-size: 0.75rem;
            padding: 0.4rem 0.75rem;
            border-radius: 999px;
            letter-spacing: 0.2px;
        }

        .form-switch .form-check-input {
            cursor: pointer;
            width: 3rem;
            height: 1.5rem;
        }

        .form-switch .form-check-input:disabled {
            cursor: not-allowed;
            opacity: 0.5;
        }

        .form-check-label {
            cursor: pointer;
            margin-left: 0.5rem;
        }

        .status-switch {
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }

        .status-toggle {
            width: 52px;
            height: 28px;
            background: var(--gray-300);
            border: 1px solid var(--gray-300);
            box-shadow: inset 0 0 0 1px rgba(0,0,0,0.02);
            transition: all 0.25s ease;
        }

        .status-toggle:checked {
            background: linear-gradient(120deg, #4f8df7, #0b3c8c);
            border-color: #4f8df7;
        }

        .status-toggle:focus {
            box-shadow: 0 0 0 3px rgba(79, 141, 247, 0.25);
        }

        .status-toggle::before {
            width: 22px;
            height: 22px;
            top: 2px;
            left: 2px;
            background: white;
            box-shadow: 0 2px 6px rgba(0,0,0,0.15);
            transition: transform 0.25s ease;
        }

        .status-toggle:checked::before {
            transform: translateX(24px);
        }

        .status-label {
            font-weight: 600;
            color: var(--gray-700);
        }

        .card {
            border: 1px solid var(--gray-200);
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-xs);
        }

        .card-body {
            padding: 1.5rem;
        }

        table thead {
            background: var(--gray-100);
        }

        table thead th {
            font-weight: 600;
            color: var(--gray-700);
            border-bottom-width: 1px;
        }

        table tbody tr:hover {
            background: var(--gray-50);
        }

        .filter-card {
            border: 1px solid var(--gray-200);
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-xs);
        }

        .filter-card .form-label {
            font-weight: 600;
            color: var(--gray-700);
        }

        .btn-outline-secondary {
            border-radius: var(--radius-md);
        }

        .btn-primary {
            border-radius: var(--radius-md);
            box-shadow: var(--shadow-xs);
        }
    `]
})
export class UsersListComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly authService = inject(AuthService);
    private readonly usersService = inject(UsersService);
    private readonly destroyRef = inject(DestroyRef);

    protected readonly users = signal<User[]>([]);
    protected readonly isLoading = signal<boolean>(false);
    protected readonly errorMessage = signal<string>('');
    protected readonly successMessage = signal<string>('');
    protected readonly isTogglingUser = signal<string | null>(null);
    protected readonly isDeletingUser = signal<string | null>(null);
    protected readonly currentPage = signal<number>(1);
    protected readonly totalPages = signal<number>(1);
    protected readonly totalItems = signal<number>(0);
    protected readonly limit = signal<number>(5);
    protected readonly searchTerm = signal<string>('');
    protected readonly roleFilter = signal<string>('');
    protected readonly activeFilter = signal<string>('');
    
    protected readonly availableRoles = ['Socio', 'Gerente', 'Abogado', 'Auxiliar jurA-dico', 'AdministraciA3n y tesorerA-a', 'Usuario invitado'];

    ngOnInit(): void {
        this.LoadUsers();
    }

    protected LoadUsers(page: number = 1): void {
        this.isLoading.set(true);
        this.errorMessage.set('');

        const params: any = { 
            page, 
            limit: this.limit(),
            sortBy: 'createdAt',
            sortOrder: 'ASC'
        };

        if (this.searchTerm()) {
            params.search = this.searchTerm();
        }

        if (this.roleFilter()) {
            params.role = this.roleFilter();
        }

        if (this.activeFilter()) {
            params.active = this.activeFilter() === 'active';
        }

        this.usersService.GetUsersPaginated(params)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (response: any) => {
                    if (response.success && response.data) {
                        const mappedUsers = response.data.map((user: any) => ({
                            id: user.id?.toString() || '',
                            firstName: user.firstName || '',
                            lastName: user.lastName || '',
                            email: user.email || '',
                            role: user.role || 'Usuario invitado',
                            permissions: [],
                            isEmailVerified: user.emailVerified || false,
                            isActive: user.active !== undefined ? user.active : true,
                            createdAt: user.createdAt || new Date().toISOString(),
                            updatedAt: user.updatedAt || new Date().toISOString(),
                            lastLoginAt: user.lastLoginAt || undefined
                        }));
                        
                        this.users.set(mappedUsers);
                        this.currentPage.set(response.meta?.currentPage || 1);
                        this.totalPages.set(response.meta?.totalPages || 1);
                        this.totalItems.set(response.meta?.totalItems || 0);
                    }
                    this.isLoading.set(false);
                },
                error: (error: any) => {
                    this.errorMessage.set('Error al cargar usuarios. Por favor, intenta de nuevo.');
                    this.isLoading.set(false);
                }
            });
    }

    protected OnSearchChange(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.searchTerm.set(input.value);
        this.LoadUsers(1);
    }

    protected OnRoleFilterChange(event: Event): void {
        const select = event.target as HTMLSelectElement;
        this.roleFilter.set(select.value);
        this.LoadUsers(1);
    }

    protected OnActiveFilterChange(event: Event): void {
        const select = event.target as HTMLSelectElement;
        this.activeFilter.set(select.value);
        this.LoadUsers(1);
    }

    protected ClearFilters(): void {
        this.searchTerm.set('');
        this.roleFilter.set('');
        this.activeFilter.set('');
        this.LoadUsers(1);
    }

    protected GoToPage(page: number): void {
        if (page < 1 || page > this.totalPages()) {
            return;
        }
        this.LoadUsers(page);
    }

    protected ToggleUserStatus(user: User): void {
        this.isTogglingUser.set(user.id.toString());
        this.errorMessage.set('');
        const newStatus = !user.isActive;

        this.usersService.UpdateUser(Number(user.id), { active: newStatus })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (response: any) => {
                    if (response.data) {
                        const updatedUserData = response.data;
                        this.users.update((users: User[]) => 
                            users.map((u: User) => u.id === user.id ? {
                                ...u,
                                isActive: updatedUserData.active !== undefined ? updatedUserData.active : newStatus,
                                isEmailVerified: updatedUserData.emailVerified,
                                firstName: updatedUserData.firstName,
                                lastName: updatedUserData.lastName,
                                email: updatedUserData.email,
                                lastLoginAt: updatedUserData.lastLoginAt,
                                updatedAt: updatedUserData.updatedAt
                            } : u)
                        );
                    } else {
                        this.users.update((users: User[]) => 
                            users.map((u: User) => u.id === user.id ? { ...u, isActive: newStatus } : u)
                        );
                    }
                    this.successMessage.set(
                        `Usuario ${user.firstName} ${user.lastName} ${newStatus ? 'activado' : 'desactivado'} correctamente`
                    );
                    this.isTogglingUser.set(null);
                    
                    setTimeout(() => this.successMessage.set(''), 3000);
                },
                error: (error: any) => {
                    this.errorMessage.set('Error al actualizar el estado del usuario. Por favor, intenta de nuevo.');
                    this.isTogglingUser.set(null);
                }
            });
    }

    protected DeleteUser(user: User): void {
        const confirmMessage = `¿Estás seguro de eliminar al usuario ${user.firstName} ${user.lastName}?`;
        
        if (!confirm(confirmMessage)) {
            return;
        }

        this.isDeletingUser.set(user.id.toString());
        this.errorMessage.set('');
        this.successMessage.set('');

        this.usersService.DeleteUser(Number(user.id))
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.users.update(users => users.filter(u => u.id !== user.id));
                    this.successMessage.set(`Usuario ${user.firstName} ${user.lastName} eliminado de la lista`);
                    this.isDeletingUser.set(null);
                    setTimeout(() => this.successMessage.set(''), 3000);
                },
                error: () => {
                    this.errorMessage.set('Error al eliminar el usuario. Por favor, intenta de nuevo.');
                    this.isDeletingUser.set(null);
                }
            });
    }

    protected CreateUser(): void {
        this.router.navigate(['/users/create']);
    }

    protected GetRoleBadgeClass(role: string): string {
        const baseClass = 'badge';
        switch (role) {
            case 'Socio': return `${baseClass} bg-danger`;
            case 'Gerente': return `${baseClass} bg-warning text-dark`;
            case 'Abogado': return `${baseClass} bg-info`;
            case 'Auxiliar jurA-dico': return `${baseClass} bg-primary`;
            case 'AdministraciA3n y tesorerA-a': return `${baseClass} bg-success`;
            case 'Usuario invitado': return `${baseClass} bg-secondary`;
            default: return `${baseClass} bg-secondary`;
        }
    }
}
