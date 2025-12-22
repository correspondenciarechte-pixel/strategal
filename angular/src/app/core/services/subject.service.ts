import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse } from '@app/core/models/api-response.model';
import { ApiService } from './api.service'; 

export interface Subject {
  id: number;
  name: string;
  authorities?: any[];
}

export interface DashboardCard {
  title: string;
  description: string;
  route: string;
  queryParams?: Record<string, any>;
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

  GetVisibleSubjects(): Observable<ApiResponse<Subject[]>> {
    return this.apiService.Get<Subject[]>('subjects/GetVisibleSubjects');
  }

  public GetDashboardCards(subject: any, subjectId: number): DashboardCard[] {
    const cards: DashboardCard[] = [];
    
    const authorities = subject.authorities || [];

    const infoCards: DashboardCard[] = authorities.map((a: any) => ({
      title: 'Información de Expedientes',
      description: `${a.name}`,
      route: `/subject/${subjectId}/authority/${a.id}/cases`,
      queryParams: { authorityId: a.id, authorityName: a.name, subjectName: subject.name },
    }));

    const trackingCards: DashboardCard[] = authorities.map((a: any) => ({
      title: 'Seguimiento de Expedientes',
      description: `${a.name}`,
      route: `/subject/${subjectId}/authority/${a.id}/tracking`,
      queryParams: { authorityId: a.id, authorityName: a.name, subjectName: subject.name },
    }));

    return [...cards, ...infoCards, ...trackingCards];
  }

}