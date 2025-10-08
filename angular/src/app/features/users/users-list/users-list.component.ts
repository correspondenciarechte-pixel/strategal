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
                                        {{ errorMessage() }}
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
                                                            <span [class]="GetStatusBadgeClass(user.isActive)">
                                                                {{ user.isActive ? 'Activo' : 'Inactivo' }}
                                                            </span>
                                                        </td>
                                                        <td>{{ user.lastLoginAt ? (user.lastLoginAt | date:'short') : 'Nunca' }}</td>
                                                        <td>
                                                            <div class="btn-group btn-group-sm">
                                                                <button type="button" class="btn btn-outline-primary">
                                                                    <i class="bi bi-eye"></i>
                                                                </button>
                                                                <button type="button" class="btn btn-outline-secondary">
                                                                    <i class="bi bi-pencil"></i>
                                                                </button>
                                                                <button type="button" class="btn btn-outline-danger">
                                                                    <i class="bi bi-trash"></i>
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
    `]
})
export class UsersListComponent implements OnInit {
    private readonly router = inject(Router);
    private readonly authService = inject(AuthService);
    private readonly usersService = inject(UsersService);
    private readonly destroyRef = inject(DestroyRef);

    // ✅ Updated for real data
    protected readonly users = signal<User[]>([]);
    protected readonly isLoading = signal<boolean>(false);
    protected readonly errorMessage = signal<string>('');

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
                    this.errorMessage.set('Error al cargar usuarios');
                    this.isLoading.set(false);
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

    protected GetStatusBadgeClass(active: boolean): string {
        return active ? 'badge bg-success' : 'badge bg-secondary';
    }
}