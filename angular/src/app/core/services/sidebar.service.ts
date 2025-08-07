// ✅ Jarabesoft Standard: Sidebar State Service
import { Injectable, signal } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class SidebarService {
    // ✅ Signals for reactive state
    private readonly _isCollapsed = signal<boolean>(false);
    private readonly _isMobileMenuOpen = signal<boolean>(false);

    // ✅ Public readonly signals
    public readonly isCollapsed = this._isCollapsed.asReadonly();
    public readonly isMobileMenuOpen = this._isMobileMenuOpen.asReadonly();

    // ✅ Jarabesoft Standard: PascalCase methods
    public ToggleSidebar(): void {
        if (this.IsMobile()) {
            this._isMobileMenuOpen.update(current => !current);
        } else {
            this._isCollapsed.update(current => !current);
        }
    }

    public CloseMobileMenu(): void {
        this._isMobileMenuOpen.set(false);
    }

    public CollapseSidebar(): void {
        this._isCollapsed.set(true);
    }

    public ExpandSidebar(): void {
        this._isCollapsed.set(false);
    }

    private IsMobile(): boolean {
        return typeof window !== 'undefined' && window.innerWidth <= 991.98;
    }
}