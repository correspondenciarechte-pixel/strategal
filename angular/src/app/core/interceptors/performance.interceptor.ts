// ✅ Jarabesoft Standard: Performance Optimization Interceptor
import { HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap, finalize } from 'rxjs/operators';

export const performanceInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const startTime = performance.now();
  const markName = `http-${req.method}-${req.url}`;

  // ✅ Create performance mark at the start
  try {
    if (performance.mark) {
      performance.mark(`${markName}-start`);
    }
  } catch (e) {
    // Ignore mark creation errors
  }

  // ✅ Add performance headers
  const optimizedReq = req.clone({
    setHeaders: {
      'X-Requested-With': 'XMLHttpRequest',
      'Cache-Control': req.method === 'GET' ? 'max-age=300' : 'no-cache',
      'Pragma': req.method === 'GET' ? '' : 'no-cache'
    }
  });

  return next(optimizedReq).pipe(
    tap(event => {
      if (event instanceof HttpResponse) {
        const duration = performance.now() - startTime;
        
        // ✅ Log slow requests in development
        if (duration > 1000) {
          console.warn(`🐌 Slow request detected: ${req.method} ${req.url} took ${duration.toFixed(2)}ms`);
        }

        // ✅ Log performance metrics with proper error handling
        try {
          if (performance.mark && performance.measure) {
            performance.mark(`${markName}-end`);
            // Check if start mark exists before measuring
            const marks = performance.getEntriesByName(`${markName}-start`, 'mark');
            if (marks.length > 0) {
              performance.measure(markName, `${markName}-start`, `${markName}-end`);
            }
          }
        } catch (e) {
          // Ignore performance measurement errors
          console.debug('Performance measurement error:', e);
        }

        // ✅ Log request timing in development
        if (!window.location.href.includes('prod')) {
          console.debug(`📊 ${req.method} ${req.url} - ${duration.toFixed(2)}ms`);
        }
      }
    }),
    finalize(() => {
      // ✅ Cleanup performance marks with error handling
      try {
        if (performance.clearMarks && performance.clearMeasures) {
          performance.clearMarks(`${markName}-start`);
          performance.clearMarks(`${markName}-end`);
          performance.clearMeasures(markName);
        }
      } catch (e) {
        // Ignore cleanup errors
      }
    })
  );
};