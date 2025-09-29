import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { AuthService } from './core/services/auth.service';
import { LayoutComponent } from './shared/components/layout/layout.component';
import { LoadingSpinnerComponent } from './shared/components/loading-spinner/loading-spinner.component';
import { ToastComponent } from './shared/components/toast/toast.component';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [
        CommonModule,
        LayoutComponent,
        LoadingSpinnerComponent,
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