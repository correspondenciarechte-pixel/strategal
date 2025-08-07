// ✅ Jarabesoft Standard: System Settings Component
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
    selector: 'app-system',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="container-fluid py-4">
            <div class="page-header">
                <h1 class="h3 mb-0">
                    <i class="bi bi-sliders me-2"></i>
                    Configuración del Sistema
                </h1>
                <p class="text-muted">Configuraciones globales y parámetros del sistema</p>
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
export class SystemComponent {}