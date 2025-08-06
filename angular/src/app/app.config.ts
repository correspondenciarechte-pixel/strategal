import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';

export const appConfig: ApplicationConfig = {
    providers: [
        // Change Detection optimizada
        provideZoneChangeDetection({ eventCoalescing: true }),

        // Router
        provideRouter(routes),

        // HTTP Client con interceptors funcionales
        provideHttpClient(
            withInterceptors([
                loadingInterceptor,
                authInterceptor
            ])
        ),

        // Animations
        provideAnimations()
    ]
}; 