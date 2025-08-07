// ✅ Jarabesoft Standard: Backups Component
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
    selector: 'app-backups',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="container-fluid py-4">
            <div class="page-header">
                <h1 class="h3 mb-0">
                    <i class="bi bi-cloud-download me-2"></i>
                    Gestión de Respaldos
                </h1>
                <p class="text-muted">Administración de copias de seguridad del sistema</p>
            </div>
            <div class="row mt-4">
                <div class="col-12">
                    <div class="card">
                        <div class="card-body text-center py-5">
                            <i class="bi bi-cloud-download text-primary" style="font-size: 4rem;"></i>
                            <h4 class="mt-3">Sistema de Respaldos</h4>
                            <p class="text-muted">Funcionalidad disponible solo para SuperAdmin</p>
                            <button class="btn btn-primary" disabled>
                                <i class="bi bi-download me-2"></i>
                                Crear Respaldo
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    styles: [`
        .page-header {
            background: white;
            padding: 2rem;
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-sm);
            border-left: 4px solid var(--primary-500);
        }
    `]
})
export class BackupsComponent {}