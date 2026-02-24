import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';

/**
 * Interceptor que transforma FormData con campos anidados (ej: newClient[name])
 * en objetos anidados (ej: newClient: { name: ... })
 * 
 * Esto resuelve el problema de que FormData no parsea automáticamente
 * campos anidados como objetos anidados.
 */
@Injectable()
export class FormDataTransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const body = request.body;

    if (body && typeof body === 'object') {
      // Transformar campos newClient[field] a objeto newClient
      const newClient: any = {};
      let hasNewClientFields = false;

      Object.keys(body).forEach(key => {
        if (key.startsWith('newClient[') && key.endsWith(']')) {
          const fieldName = key.slice(10, -1);
          const fieldValue = body[key];
          if (fieldValue !== undefined && fieldValue !== null && fieldValue !== '') {
            newClient[fieldName] = fieldValue;
          }
          hasNewClientFields = true;
          delete body[key];
        }
      });

      if (hasNewClientFields && Object.keys(newClient).length > 0) {
        body.newClient = newClient;
      }

      // Si newClient viene como JSON stringificado, parsearlo
      if (body.newClient && typeof body.newClient === 'string' && body.newClient.trim().startsWith('{')) {
        try {
          body.newClient = JSON.parse(body.newClient);
        } catch (e) {
          // Si falla el parseo, mantener el objeto construido desde campos anidados
          console.error('Error parsing newClient JSON:', e);
        }
      }
    }

    return next.handle();
  }
}

