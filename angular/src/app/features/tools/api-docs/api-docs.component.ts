// ✅ Jarabesoft Standard: API Docs Component
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
    selector: 'app-api-docs',
    standalone: true,
    imports: [CommonModule],
    template: `
        <div class="container-fluid py-4">
            <div class="page-header">
                <h1 class="h3 mb-0">
                    <i class="bi bi-code-square me-2"></i>
                    Documentación API
                </h1>
                <p class="text-muted">Documentación Swagger de la API</p>
            </div>
            <div class="row mt-4">
                <div class="col-12">
                    <div class="card">
                        <div class="card-body text-center py-5">
                            <i class="bi bi-code-square text-primary" style="font-size: 4rem;"></i>
                            <h4 class="mt-3">API Documentation</h4>
                            <p class="text-muted">La documentación Swagger está disponible en:</p>
                            <a href="http://localhost:3000/api/docs" target="_blank" class="btn btn-primary">
                                <i class="bi bi-box-arrow-up-right me-2"></i>
                                Abrir Swagger UI
                            </a>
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
export class ApiDocsComponent {}