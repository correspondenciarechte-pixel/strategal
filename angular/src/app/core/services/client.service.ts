import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from './api.service';
import { Client } from '../models/client.interface'; 
import { ApiResponse } from '@app/core/models/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class ClientService {
  
  private apiService = inject(ApiService);

  SearchByName(name: string): Observable<Client[]> {

    const params = { name };
    const cacheTimeMs = 30000; 

    return this.apiService.Get<Client[]>('clients/search', params, cacheTimeMs)
      .pipe(
        map(response => response.data || []) 
      );
  }

  GetClientsPaginated(params: {
    page?: number;
    limit?: number;
    search?: string;
    caseNumber?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Observable<ApiResponse<any>> {
    const queryParams = new URLSearchParams();

    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.search && params.search.trim()) queryParams.append('search', params.search.trim());
    if (params.caseNumber && params.caseNumber.trim()) queryParams.append('caseNumber', params.caseNumber.trim());
    if (params.sortBy) queryParams.append('sortBy', params.sortBy);
    if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder);

    const queryString = queryParams.toString();
    const endpoint = queryString
      ? `clients/paginated?${queryString}`
      : 'clients/paginated';

    return this.apiService.Get<any>(endpoint);
  }

  Create(data: {
    name: string;
    email: string;
    phoneNumber?: string;
    address?: string;
  }): Observable<ApiResponse<Client>> {
    return this.apiService.Post<Client>('clients', data);
  }

  Update(id: number, data: {
    name?: string;
    email?: string;
    phoneNumber?: string;
    address?: string;
  }): Observable<ApiResponse<Client>> {
    return this.apiService.Patch<Client>(`clients/${id}`, data);
  }

  GetById(id: number): Observable<ApiResponse<Client>> {
    return this.apiService.Get<Client>(`clients/${id}`);
  }
}