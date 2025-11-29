import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service'; 

export interface NotificationRule {
  Id?: number;
  SubjectId: number;
  AuthId: number | null;
  TableId?: number | null;
  HeaderId?: number | null;
  IsTrackingTable: boolean;
  IsSendToUsers: boolean;
  IsSendToClients: boolean;
  TriggerType: 1 | 2; 
  DaysBeforeLag?: number;
  DaysAfterLag?: number;
  Channel: string[];
  Template: string;
  LastTriggerAt?: Date;
  IsActive: boolean;
  Frequency?: string; 
  EventKey?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationRulesService {
  private readonly endpoint = 'notification-rules'; 

  constructor(private apiService: ApiService) {}

  GetAll(): Observable<any> {
    return this.apiService.Get(this.endpoint);
  }

  Create(rule: NotificationRule): Observable<any> {
    return this.apiService.Post(this.endpoint, rule);
  }

  Update(id: number, rule: NotificationRule): Observable<any> {
    return this.apiService.Patch(`${this.endpoint}/${id}`, rule);
  }

  Delete(id: number): Observable<any> {
    return this.apiService.Delete(`${this.endpoint}/${id}`);
  }
}