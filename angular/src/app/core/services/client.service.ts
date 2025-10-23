import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from './api.service';
import { Client } from '../models/client.interface'; 
import { ApiResponse } from '../models/api-response.model';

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
}