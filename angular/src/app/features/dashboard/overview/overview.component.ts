// ✅ Jarabesoft Standard: Overview Component
import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AuthService } from '@app/core/services/auth.service';
import { RoleService } from '@app/core/services/role.service';

@Component({
    selector: 'app-overview',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="overview-container">
            <div class="container-fluid py-4">
                <!-- Page Header -->
                <div class="row mb-4">
                    <div class="col-12">
                        <div class="page-header">
                            <h1 class="h3 mb-0">
                                <i class="bi bi-graph-up me-2"></i>
                                Resumen General
                            </h1>
                            <p class="text-muted">Vista general del sistema y estadísticas</p>
                        </div>
                    </div>
                </div>

                <!-- Stats Overview -->
                <div class="row g-4 mb-4">
                    <div class="col-xl-3 col-md-6">
                        <div class="stats-card">
                            <div class="card-body">
                                <div class="d-flex align-items-center">
                                    <div class="stats-icon bg-primary">
                                        <i class="bi bi-people"></i>
                                    </div>
                                    <div class="ms-3">
                                        <div class="stats-value">1,234</div>
                                        <div class="stats-label">Usuarios Totales</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-xl-3 col-md-6">
                        <div class="stats-card">
                            <div class="card-body">
                                <div class="d-flex align-items-center">
                                    <div class="stats-icon bg-success">
                                        <i class="bi bi-graph-up-arrow"></i>
                                    </div>
                                    <div class="ms-3">
                                        <div class="stats-value">98.5%</div>
                                        <div class="stats-label">Disponibilidad</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-xl-3 col-md-6">
                        <div class="stats-card">
                            <div class="card-body">
                                <div class="d-flex align-items-center">
                                    <div class="stats-icon bg-warning">
                                        <i class="bi bi-clock"></i>
                                    </div>
                                    <div class="ms-3">
                                        <div class="stats-value">2.3s</div>
                                        <div class="stats-label">Tiempo Promedio</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-xl-3 col-md-6">
                        <div class="stats-card">
                            <div class="card-body">
                                <div class="d-flex align-items-center">
                                    <div class="stats-icon bg-info">
                                        <i class="bi bi-activity"></i>
                                    </div>
                                    <div class="ms-3">
                                        <div class="stats-value">456</div>
                                        <div class="stats-label">Sesiones Activas</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Quick Actions -->
                <div class="row g-4">
                    <div class="col-lg-8">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">
                                    <i class="bi bi-activity me-2"></i>
                                    Actividad Reciente
                                </h5>
                            </div>
                            <div class="card-body">
                                <div class="activity-timeline">
                                    <div class="activity-item">
                                        <div class="activity-icon bg-primary">
                                            <i class="bi bi-person-plus"></i>
                                        </div>
                                        <div class="activity-content">
                                            <div class="activity-title">Nuevo usuario registrado</div>
                                            <div class="activity-time">Hace 5 minutos</div>
                                        </div>
                                    </div>
                                    
                                    <div class="activity-item">
                                        <div class="activity-icon bg-success">
                                            <i class="bi bi-check-circle"></i>
                                        </div>
                                        <div class="activity-content">
                                            <div class="activity-title">Sistema actualizado</div>
                                            <div class="activity-time">Hace 1 hora</div>
                                        </div>
                                    </div>
                                    
                                    <div class="activity-item">
                                        <div class="activity-icon bg-warning">
                                            <i class="bi bi-exclamation-triangle"></i>
                                        </div>
                                        <div class="activity-content">
                                            <div class="activity-title">Mantenimiento programado</div>
                                            <div class="activity-time">Hace 2 horas</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-lg-4">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">
                                    <i class="bi bi-speedometer2 me-2"></i>
                                    Estado del Sistema
                                </h5>
                            </div>
                            <div class="card-body">
                                <div class="system-status">
                                    <div class="status-item">
                                        <div class="status-label">Base de Datos</div>
                                        <div class="status-indicator status-online">
                                            <i class="bi bi-circle-fill"></i> En línea
                                        </div>
                                    </div>
                                    
                                    <div class="status-item">
                                        <div class="status-label">API</div>
                                        <div class="status-indicator status-online">
                                            <i class="bi bi-circle-fill"></i> En línea
                                        </div>
                                    </div>
                                    
                                    <div class="status-item">
                                        <div class="status-label">Almacenamiento</div>
                                        <div class="status-indicator status-warning">
                                            <i class="bi bi-circle-fill"></i> 85% usado
                                        </div>
                                    </div>
                                    
                                    <div class="status-item">
                                        <div class="status-label">Respaldos</div>
                                        <div class="status-indicator status-online">
                                            <i class="bi bi-circle-fill"></i> Actualizado
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    styles: [`
        .overview-container {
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

        .stats-card {
            background: white;
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-sm);
            border: none;
            transition: var(--transition-base);

            &:hover {
                box-shadow: var(--shadow-md);
                transform: translateY(-2px);
            }
        }

        .stats-icon {
            width: 60px;
            height: 60px;
            border-radius: var(--radius-md);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 1.5rem;
        }

        .stats-value {
            font-size: 2rem;
            font-weight: 700;
            color: var(--gray-800);
            line-height: 1;
        }

        .stats-label {
            font-size: 0.875rem;
            color: var(--gray-600);
            font-weight: 500;
        }

        .activity-timeline {
            .activity-item {
                display: flex;
                align-items: center;
                padding: 1rem 0;
                border-bottom: 1px solid var(--gray-200);

                &:last-child {
                    border-bottom: none;
                }
            }

            .activity-icon {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                margin-right: 1rem;
            }

            .activity-title {
                font-weight: 600;
                color: var(--gray-800);
            }

            .activity-time {
                font-size: 0.875rem;
                color: var(--gray-600);
            }
        }

        .system-status {
            .status-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 0.75rem 0;
                border-bottom: 1px solid var(--gray-200);

                &:last-child {
                    border-bottom: none;
                }
            }

            .status-label {
                font-weight: 600;
                color: var(--gray-800);
            }

            .status-indicator {
                font-size: 0.875rem;
                font-weight: 500;

                &.status-online {
                    color: var(--success-600);
                }

                &.status-warning {
                    color: var(--warning-600);
                }

                &.status-offline {
                    color: var(--danger-600);
                }
            }
        }
    `]
})
export class OverviewComponent {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly authService = inject(AuthService);
    private readonly roleService = inject(RoleService);

    // ✅ Signals for reactive state
    protected readonly currentUser = this.authService.currentUser;
    protected readonly userRole = this.authService.userRole;
}