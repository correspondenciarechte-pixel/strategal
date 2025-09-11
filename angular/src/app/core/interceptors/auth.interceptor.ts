import { HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.GetToken();

  // Clone request and add authorization header if token exists
  let authReq = req;
  if (token) {
    authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`)
    });
  }

  return next(authReq).pipe(
    catchError(error => {
      // Handle 401 Unauthorized errors
      if (error.status === 401) {
        if (token) {
        return authService.RefreshToken().pipe(
          switchMap(() => {
            const newToken = authService.GetToken();
            const retryReq = req.clone({
              headers: req.headers.set('Authorization', `Bearer ${newToken}`)
            });
            return next(retryReq);
          }),
          catchError(refreshError => {
            authService.CleanupExpiredTokens().subscribe({
              next: () => {
                authService.Logout().subscribe({
                  next: () => {
                    router.navigate(['/auth/login']);
                  },
                  error: () => {
                    // Force navigation even if logout fails
                    router.navigate(['/auth/login']);
                  }
                });
              },
              error: () => {
                authService.Logout().subscribe({
                  next: () => {
                    router.navigate(['/auth/login']);
                  },
                  error: () => {
                    router.navigate(['/auth/login']);
                  }
                });
              }
            });
            return throwError(() => refreshError);
          })
        );
        } else {
          // No token available, redirect to login immediately  
          router.navigate(['/auth/login']);
          return throwError(() => error);
        }
      }

      return throwError(() => error);
    })
  );
}; 