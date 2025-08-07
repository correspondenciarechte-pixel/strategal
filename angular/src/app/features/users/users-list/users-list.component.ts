// ✅ Jarabesoft Standard: Users List Component
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';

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
                                            @for (user of mockUsers(); track user.id) {
                                                <tr>
                                                    <td>
                                                        <div class="d-flex align-items-center">
                                                            <div class="user-avatar me-3">
                                                                <i class="bi bi-person-circle"></i>
                                                            </div>
                                                            <div>
                                                                <div class="fw-semibold">{{ user.name }}</div>
                                                                <small class="text-muted">{{ '@' + user.username }}</small>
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
                                                        <span [class]="GetStatusBadgeClass(user.active)">
                                                            {{ user.active ? 'Activo' : 'Inactivo' }}
                                                        </span>
                                                    </td>
                                                    <td>{{ user.lastLogin }}</td>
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
export class UsersListComponent {
    private readonly router = inject(Router);
    private readonly authService = inject(AuthService);

    // Mock data for demonstration
    protected readonly mockUsers = signal([
        {
            id: 1,
            name: 'Super Admin',
            username: 'superadmin',
            email: 'superadmin@authtemplate.com',
            role: 'SuperAdmin',
            active: true,
            lastLogin: 'Hace 2 horas'
        },
        {
            id: 2,
            name: 'Administrator',
            username: 'admin',
            email: 'admin@authtemplate.com',
            role: 'Admin',
            active: true,
            lastLogin: 'Hace 1 día'
        },
        {
            id: 3,
            name: 'Moderator User',
            username: 'moderator',
            email: 'moderator@authtemplate.com',
            role: 'Moderator',
            active: true,
            lastLogin: 'Hace 3 días'
        },
        {
            id: 4,
            name: 'Regular User',
            username: 'user',
            email: 'user@authtemplate.com',
            role: 'User',
            active: false,
            lastLogin: 'Hace 1 semana'
        }
    ]);

    protected CreateUser(): void {
        this.router.navigate(['/users/create']);
    }

    protected GetRoleBadgeClass(role: string): string {
        const baseClass = 'badge';
        switch (role) {
            case 'SuperAdmin': return `${baseClass} bg-danger`;
            case 'Admin': return `${baseClass} bg-warning text-dark`;
            case 'Moderator': return `${baseClass} bg-info`;
            case 'User': return `${baseClass} bg-primary`;
            default: return `${baseClass} bg-secondary`;
        }
    }

    protected GetStatusBadgeClass(active: boolean): string {
        return active ? 'badge bg-success' : 'badge bg-secondary';
    }
}