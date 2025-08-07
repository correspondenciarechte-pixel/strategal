// ✅ Jarabesoft Standard: Analytics Component
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
    selector: 'app-analytics',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="container-fluid py-4">
            <div class="page-header">
                <h1 class="h3 mb-0">
                    <i class="bi bi-graph-up-arrow me-2"></i>
                    Analíticas
                </h1>
                <p class="text-muted">Estadísticas y métricas del sistema</p>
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
export class AnalyticsComponent {}