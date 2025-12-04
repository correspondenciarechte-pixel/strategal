import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from 'src/app/core/services/api.service'; 
import { ApiResponse } from '../models/api-response.model';
import { Subject } from './subject.service';

export interface Room {
  id?: number;
  roomName: string;
  roomNumber: number;
  materia: string; 
  createdAt?: string;
  updatedAt?: string;
  subject?: Subject;     
  subjectId?: number;
}

@Injectable({
  providedIn: 'root'
})
export class RoomService {
  private endpoint = 'rooms'; 

  constructor(private apiService: ApiService) { }

  GetAll(): Observable<ApiResponse<Room[]>> {
    return this.apiService.Get<Room[]>(this.endpoint);
  }

  Create(room: Room): Observable<any> {
    return this.apiService.Post(this.endpoint, room);
  }

  Update(id: number, room: Room): Observable<any> {
    return this.apiService.Patch(`${this.endpoint}/${id}`, room);
  }

  Delete(id: number): Observable<any> {
    return this.apiService.Delete(`${this.endpoint}/${id}`);
  }
}