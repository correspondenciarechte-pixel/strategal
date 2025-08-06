import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from './shared/components/footer/footer.component';
import { LoadingSpinnerComponent } from './shared/components/loading-spinner/loading-spinner.component';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { ToastComponent } from './shared/components/toast/toast.component';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [
        CommonModule,
        RouterOutlet,
        NavbarComponent,
        FooterComponent,
        LoadingSpinnerComponent,
        ToastComponent
    ],
    template: `
        <div class="app-wrapper">
            <app-navbar></app-navbar>
            <main class="main-wrapper">
                <router-outlet></router-outlet>
            </main>
            <app-footer></app-footer>
        </div>
        <app-loading-spinner></app-loading-spinner>
        <app-toast></app-toast>
    `,
    styles: [`
        .app-wrapper {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }
        
        .main-wrapper {
            flex: 1 0 auto;
            position: relative;
        }
        
        app-footer {
            flex-shrink: 0;
        }
    `],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
    title = 'angular-auth-template';
} 