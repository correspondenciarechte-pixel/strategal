import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
        <div class="not-found-container">
            <div class="container">
                <div class="row justify-content-center">
                    <div class="col-lg-6">
                        <div class="text-center">
                            <div class="error-number mb-4">
                                <span class="display-1 fw-bold text-primary">404</span>
                            </div>
                            
                            <div class="error-icon mb-4">
                                <i class="bi bi-exclamation-triangle text-warning" style="font-size: 4rem;"></i>
                            </div>
                            
                            <h1 class="h3 fw-bold mb-3">Página no encontrada</h1>
                            <p class="text-muted mb-4 lead">
                                Lo sentimos, la página que buscas no existe o ha sido movida.
                            </p>
                            
                            <div class="d-grid gap-2 d-md-flex justify-content-md-center">
                                <a routerLink="/" class="btn btn-primary btn-lg">
                                    <i class="bi bi-house me-2"></i>
                                    Ir al Inicio
                                </a>
                                <button 
                                    type="button" 
                                    class="btn btn-outline-secondary btn-lg"
                                    (click)="goBack()"
                                >
                                    <i class="bi bi-arrow-left me-2"></i>
                                    Volver Atrás
                                </button>
                            </div>
                            
                            <div class="mt-5">
                                <p class="text-muted small">
                                    Si crees que esto es un error, por favor 
                                    <a href="mailto:support@example.com" class="text-decoration-none">
                                        contáctanos
                                    </a>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
  styles: [`
        .not-found-container {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 2rem 0;
        }

        .error-number {
            position: relative;
        }

        .error-number::before {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 200px;
            height: 200px;
            background: linear-gradient(45deg, var(--bs-primary), var(--bs-secondary));
            border-radius: 50%;
            opacity: 0.1;
            z-index: -1;
        }

        .btn-lg {
            padding: 0.75rem 2rem;
        }

        @media (max-width: 768px) {
            .error-number span {
                font-size: 4rem !important;
            }
            
            .error-icon i {
                font-size: 3rem !important;
            }
        }
    `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotFoundComponent {
  protected goBack(): void {
    window.history.back();
  }
} 