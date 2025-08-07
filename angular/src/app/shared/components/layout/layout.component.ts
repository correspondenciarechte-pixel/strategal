// ✅ Jarabesoft Standard: Main Layout Component with Sidebar Integration
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';
import { FooterComponent } from '../footer/footer.component';
import { NavbarComponent } from '../navbar/navbar.component';
import { SidebarComponent } from '../sidebar/sidebar.component';

@Component({
    selector: 'app-layout',
    standalone: true,
    imports: [CommonModule, RouterOutlet, NavbarComponent, SidebarComponent, FooterComponent],
    templateUrl: './layout.component.html',
    styleUrls: ['./layout.component.scss']
})
export class LayoutComponent {
    // ✅ Dependency Injection using inject() - Angular 19 best practice
    private readonly authService = inject(AuthService);

    // ✅ Signals for reactive state
    protected readonly isAuthenticated = this.authService.isAuthenticated;
    protected readonly isLoading = this.authService.isLoading;
    protected readonly sidebarCollapsed = signal<boolean>(false);

    // ✅ Jarabesoft Standard: PascalCase methods
    protected OnSidebarToggle(collapsed: boolean): void {
        this.sidebarCollapsed.set(collapsed);
    }
}