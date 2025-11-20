import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { AuthService } from './core/services/auth.service';
import { BreadcrumbService } from './core/services/breadcrumb.service';
import { LayoutComponent } from './shared/components/layout/layout.component';
import { ToastComponent } from './shared/components/toast/toast.component';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [
        CommonModule,
        LayoutComponent,
        ToastComponent
    ],
    template: `
        <app-layout></app-layout>
        <!-- <app-loading-spinner></app-loading-spinner> -->
        <app-toast></app-toast>
    `,
    styles: [`
        /* Layout styles moved to layout.component.scss */
    `],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent implements OnInit {
    private readonly authService = inject(AuthService);
    private readonly breadcrumbService = inject(BreadcrumbService); // Inicializa el servicio de breadcrumbs
    title = 'angular-auth-template';

    ngOnInit(): void {
        this.authService.CleanupExpiredTokens().subscribe({
            next: (response) => {
             
            },
            error: (error) => {
                console.warn('Error al limpiar tokens expirados:', error);
            }
        });
    }
} 