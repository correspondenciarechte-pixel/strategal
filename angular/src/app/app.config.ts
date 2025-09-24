import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection, LOCALE_ID } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { performanceInterceptor } from './core/interceptors/performance.interceptor';

// Registrar locale español
registerLocaleData(localeEs);

export const appConfig: ApplicationConfig = {
    providers: [
        // Change Detection optimizada
        provideZoneChangeDetection({ eventCoalescing: true }),

        // Router
        provideRouter(routes),

        // HTTP Client con interceptors funcionales
        provideHttpClient(
            withInterceptors([
                performanceInterceptor, // ⚠️ Temporalmente deshabilitado por error de Performance.measure
                loadingInterceptor,
                authInterceptor
            ])
        ),

        // Animations
        provideAnimations(),

        // Locale español
        { provide: LOCALE_ID, useValue: 'es' }
    ]
}; 