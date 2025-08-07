// ✅ Jarabesoft Standard: Request/Response Logging Interceptor
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const { method, url, ip } = request;
    const userAgent = request.get('User-Agent') || '';

    const startTime = Date.now();

    // ✅ Log incoming request
    this.logger.log(
      `📥 ${method} ${url} - ${ip} - ${userAgent}`,
    );

    return next
      .handle()
      .pipe(
        tap(() => {
          const { statusCode } = response;
          const contentLength = response.get('content-length');
          const duration = Date.now() - startTime;

          // ✅ Log outgoing response
          this.logger.log(
            `📤 ${method} ${url} ${statusCode} ${contentLength || 0}b - ${duration}ms`,
          );
        }),
      );
  }
}