import { HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../services/loading.service';

// Functional Interceptor for global loading management - Angular 19 best practice
export const loadingInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
    const loadingService = inject(LoadingService);

    // Exclude certain routes from global loading
    const excludedUrls = ['/auth/refresh', '/auth/logout'];
    const shouldShowLoading = !excludedUrls.some(url => req.url.includes(url));

    if (shouldShowLoading) {
        loadingService.Show();
    }

    return next(req).pipe(
        finalize(() => {
            if (shouldShowLoading) {
                loadingService.Hide();
            }
        })
    );
}; 