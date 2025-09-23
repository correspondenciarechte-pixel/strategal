import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { CacheService } from './cache.service';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly cacheService = inject(CacheService);
  private readonly baseUrl = environment.apiUrl;

  // ✅ Cached GET method
  Get<T>(endpoint: string, params?: any, cacheTtlMs?: number): Observable<ApiResponse<T>> {
    let httpParams = new HttpParams();

    if (params) {
      Object.keys(params).forEach(key => {
        if (params[key] !== null && params[key] !== undefined) {
          httpParams = httpParams.append(key, params[key].toString());
        }
      });
    }

    const cacheKey = `GET_${endpoint}_${httpParams.toString()}`;
    const request = this.http.get<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, { params: httpParams });

    // ✅ Use cache if TTL is specified
    if (cacheTtlMs !== undefined) {
      return this.cacheService.GetOrSet(cacheKey, request, cacheTtlMs);
    }

    return request;
  }

  Post<T>(endpoint: string, data?: any): Observable<ApiResponse<T>> {
    return this.http.post<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, data);
  }

  Put<T>(endpoint: string, data?: any): Observable<ApiResponse<T>> {
    return this.http.put<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, data);
  }

  Patch<T>(endpoint: string, data?: any): Observable<ApiResponse<T>> {
    return this.http.patch<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, data);
  }

  Delete<T>(endpoint: string): Observable<ApiResponse<T>> {
    return this.http.delete<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`);
  }

  UploadFile<T>(endpoint: string, file: File, additionalData?: any): Observable<ApiResponse<T>> {
    const formData = new FormData();
    formData.append('file', file);

    if (additionalData) {
      Object.keys(additionalData).forEach(key => {
        formData.append(key, additionalData[key]);
      });
    }

    return this.http.post<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, formData);
  }

  getUserNotifications(userId: number, limit = 5): Observable<any[]> {
  return this.Get<any>('alerts/user', { userId, limit }).pipe(
    map(resp => resp.data?.data ?? [])
    );
  }
} 