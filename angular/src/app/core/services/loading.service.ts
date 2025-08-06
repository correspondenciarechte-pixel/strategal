import { computed, Injectable, signal } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class LoadingService {
    // Signal for active requests counter
    private readonly _activeRequests = signal<number>(0);

    // Computed signal to determine if there is loading
    public readonly isLoading = computed(() => this._activeRequests() > 0);

    // Readonly signals for external access
    public readonly activeRequestsCount = this._activeRequests.asReadonly();

    Show(): void {
        this._activeRequests.update(count => count + 1);
        
        // ✅ Debug: Log loading state changes
        console.log('🔄 Loading Show called. Active requests:', this._activeRequests());
    }

    Hide(): void {
        this._activeRequests.update(count => Math.max(0, count - 1));
        
        // ✅ Debug: Log loading state changes
        console.log('🔄 Loading Hide called. Active requests:', this._activeRequests());
    }

    // Method to reset counter in special cases
    Reset(): void {
        this._activeRequests.set(0);
    }
} 