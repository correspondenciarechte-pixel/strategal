import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse } from '@app/core/models/api-response.model';
import { ApiService } from './api.service'; 

export interface Subject {
  id: number;
  name: string;
}

@Injectable({
  providedIn: 'root'
})
export class SubjectService {
  private apiService = inject(ApiService);

  constructor() { }

  GetAll(): Observable<ApiResponse<Subject[]>> {
    return this.apiService.Get<Subject[]>('subjects/GetAllSubjects');
  }
}