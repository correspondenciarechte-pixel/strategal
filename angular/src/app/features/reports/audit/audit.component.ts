// ✅ Jarabesoft Standard: Audit Component
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
    selector: 'app-audit',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="container-fluid py-4">
            <div class="page-header">
                <h1 class="h3 mb-0">
                    <i class="bi bi-shield-exclamation me-2"></i>
                    Auditoría
                    <span class="badge bg-warning text-dark ms-2">Pro</span>
                </h1>
                <p class="text-muted">Registro de auditoría y trazabilidad</p>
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
export class AuditComponent {}