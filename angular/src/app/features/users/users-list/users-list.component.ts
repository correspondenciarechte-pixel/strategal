// ✅ Jarabesoft Standard: Users List Component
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
    template: `
        <div class="users-container">
            <div class="container-fluid py-4">
                <!-- Page Header -->
                <div class="row mb-4">
                    <div class="col-12">
                        <div class="page-header">
                            <div class="d-flex justify-content-between align-items-center">
                                <div>
                                    <h1 class="h3 mb-0">
                                        <i class="bi bi-people me-2"></i>
                                        Lista de Usuarios
                                    </h1>
                                    <p class="text-muted mb-0">Administra los usuarios del sistema</p>
                                </div>
                                <button type="button" class="btn btn-primary" (click)="CreateUser()">
                                    <i class="bi bi-plus-lg me-2"></i>
                                    Nuevo Usuario
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Users Table -->
                <div class="row">
                    <div class="col-12">
                        <div class="card">
                            <div class="card-body">
                                @if (isLoading()) {
                                    <div class="text-center py-5">
                                        <div class="spinner-border text-primary" role="status">
                                            <span class="visually-hidden">Cargando...</span>
                                        </div>
                                    </div>
                                }

                                @if (errorMessage()) {
                                    <div class="alert alert-danger" role="alert">
                                        <i class="bi bi-exclamation-triangle me-2"></i>
                                        {{ errorMessage() }}
                                    </div>
                                }

                                @if (successMessage()) {
                                    <div class="alert alert-success alert-dismissible fade show" role="alert">
                                        <i class="bi bi-check-circle me-2"></i>
                                        {{ successMessage() }}
                                        <button type="button" class="btn-close" (click)="successMessage.set('')"></button>
                                    </div>
                                }

                                @if (!isLoading() && users().length === 0) {
                                    <div class="text-center py-5 text-muted">
                                        <i class="bi bi-inbox fs-1"></i>
                                        <p class="mt-3">No hay usuarios registrados</p>
                                    </div>
                                }

                                @if (!isLoading() && users().length > 0) {
                                    <div class="table-responsive">
                                        <table class="table table-hover">
                                            <thead>
                                                <tr>
                                                    <th>Usuario</th>
                                                    <th>Email</th>
                                                    <th>Rol</th>
                                                    <th>Estado</th>
                                                    <th>Último Acceso</th>
                                                    <th>Acciones</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                @for (user of users(); track user.id) {
                                                    <tr>
                                                        <td>
                                                            <div class="d-flex align-items-center">
                                                                <div class="user-avatar me-3">
                                                                    <i class="bi bi-person-circle"></i>
                                                                </div>
                                                                <div>
                                                                    <div class="fw-semibold">{{ user.firstName + ' ' + user.lastName }}</div>
                                                                    <small class="text-muted">{{ user.email }}</small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>{{ user.email }}</td>
                                                        <td>
                                                            <span [class]="GetRoleBadgeClass(user.role)">
                                                                {{ user.role }}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div class="form-check form-switch">
                                                                <input 
                                                                    class="form-check-input" 
                                                                    type="checkbox" 
                                                                    role="switch" 
                                                                    [id]="'switch-' + user.id"
                                                                    [checked]="user.isActive"
                                                                    [disabled]="isTogglingUser() === user.id"
                                                                    (change)="ToggleUserStatus(user)">
                                                                <label class="form-check-label" [for]="'switch-' + user.id">
                                                                    @if (isTogglingUser() === user.id) {
                                                                        <span class="spinner-border spinner-border-sm me-1"></span>
                                                                    }
                                                                    <span [class]="user.isActive ? 'text-success fw-semibold' : 'text-secondary'">
                                                                        {{ user.isActive ? 'Activo' : 'Inactivo' }}
                                                                    </span>
                                                                </label>
                                                            </div>
                                                        </td>
                                                        <td>{{ user.lastLoginAt ? (user.lastLoginAt | date:'short') : 'Nunca' }}</td>
                                                        <td>
                                                            <div class="btn-group btn-group-sm">
                                                                <button 
                                                                    type="button" 
                                                                    class="btn btn-outline-primary"
                                                                    title="Ver detalles">
                                                                    <i class="bi bi-eye"></i>
                                                                </button>
                                                                <button 
                                                                    type="button" 
                                                                    class="btn btn-outline-secondary"
                                                                    title="Editar">
                                                                    <i class="bi bi-pencil"></i>
                                                                </button>
                                                                <button 
                                                                    type="button" 
                                                                    class="btn btn-outline-danger"
                                                                    [disabled]="isDeletingUser() === user.id"
                                                                    (click)="DeleteUser(user)"
                                                                    title="Eliminar">
                                                                    @if (isDeletingUser() === user.id) {
                                                                        <span class="spinner-border spinner-border-sm"></span>
                                                                    } @else {
                                                                        <i class="bi bi-trash"></i>
                                                                    }
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                }
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    styles: [`
        .users-container {
            background: var(--gray-50);
            min-height: calc(100vh - var(--navbar-height));
        }

        .page-header {
            background: white;
            padding: 2rem;
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-sm);
            border-left: 4px solid var(--primary-500);
        }

        .user-avatar {
            font-size: 2rem;
            color: var(--gray-400);
        }

        .badge {
            font-size: 0.75rem;
            padding: 0.375rem 0.75rem;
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

    ngOnInit(): void {
        this.LoadUsers();
    }

    protected LoadUsers(): void {
        this.isLoading.set(true);
        this.errorMessage.set('');

        this.usersService.GetAllUsers()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (users: User[]) => {
                    this.users.set(users);
                    this.isLoading.set(false);
                },
                error: (error: any) => {
                    console.error('Error cargando usuarios:', error);
                    this.errorMessage.set('Error al cargar usuarios. Por favor, intenta de nuevo.');
                    this.isLoading.set(false);
                }
            });
    }

    protected ToggleUserStatus(user: User): void {
        this.isTogglingUser.set(user.id);
        this.errorMessage.set('');
        this.successMessage.set('');

        const newStatus = !user.isActive;

        console.log(`[Frontend] Toggling user ${user.id} from ${user.isActive} to ${newStatus}`);

        this.usersService.UpdateUser(parseInt(user.id), { active: newStatus })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (response: any) => {
                    console.log('[Frontend] Update response:', response);
                    
                    if (response.data) {
                        const updatedUserData = response.data;
                        this.users.update((users: User[]) => 
                            users.map((u: User) => u.id === user.id ? {
                                ...u,
                                isActive: updatedUserData.active !== undefined ? updatedUserData.active : newStatus,
                                emailVerified: updatedUserData.emailVerified,
                                firstName: updatedUserData.firstName,
                                lastName: updatedUserData.lastName,
                                email: updatedUserData.email
                            } : u)
                        );
                        console.log(`[Frontend] User ${user.id} updated with backend data. New active status: ${updatedUserData.active}`);
                    } else {
                        this.users.update((users: User[]) => 
                            users.map((u: User) => u.id === user.id ? { ...u, isActive: newStatus } : u)
                        );
                        console.log(`[Frontend] User ${user.id} updated optimistically. New active status: ${newStatus}`);
                    }
                    
                    this.successMessage.set(
                        `Usuario ${user.firstName} ${user.lastName} ${newStatus ? 'activado' : 'desactivado'} correctamente`
                    );
                    this.isTogglingUser.set(null);
                    
                    // Clear success message after 3 seconds
                    setTimeout(() => this.successMessage.set(''), 3000);
                },
                error: (error: any) => {
                    console.error('[Frontend] Error actualizando estado del usuario:', error);
                    this.errorMessage.set('Error al actualizar el estado del usuario. Por favor, intenta de nuevo.');
                    this.isTogglingUser.set(null);
                }
            });
    }

    protected DeleteUser(user: User): void {
        const confirmMessage = `¿Estás seguro de eliminar al usuario ${user.firstName} ${user.lastName}?\n\nEsta acción no se puede deshacer.`;
        
        if (!confirm(confirmMessage)) {
            return;
        }

        this.isDeletingUser.set(user.id);
        this.errorMessage.set('');
        this.successMessage.set('');

        this.usersService.DeleteUser(parseInt(user.id))
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.users.update(users => users.filter(u => u.id !== user.id));
                    this.successMessage.set(`Usuario ${user.firstName} ${user.lastName} eliminado correctamente`);
                    this.isDeletingUser.set(null);
                    setTimeout(() => this.successMessage.set(''), 3000);
                },
                error: (error: any) => {
                    console.error('Error eliminando usuario:', error);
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
            case 'Auxiliar jurídico': return `${baseClass} bg-primary`;
            case 'Administración y tesorería': return `${baseClass} bg-success`;
            case 'Usuario invitado': return `${baseClass} bg-secondary`;
            default: return `${baseClass} bg-secondary`;
        }
    }
}