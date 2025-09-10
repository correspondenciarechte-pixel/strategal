import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CaseFileService {
  private apiUrl = `${environment.apiUrl}/case-files`;
  
  constructor(private http: HttpClient) {}

  CreateCaseFile(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  GetCaseFiles(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  GetCaseFile(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  UpdateCaseFile(id: number, data: any): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, data);
  }

  DeleteCaseFile(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  GetUsers(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/users`);
  }
}