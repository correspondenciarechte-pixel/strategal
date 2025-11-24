import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Room {
  id?: number;
  roomName: string;   
  roomNumber: number; 
  createdAt?: string;
  updatedAt?: string;
}

export interface RoomResponse {
  data: Room[];
  message: string;
  statusCode: number;
  success: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class RoomService {
  private apiUrl = `${environment.apiUrl}/rooms`; 

  constructor(private http: HttpClient) { }

  getAll(): Observable<RoomResponse> {
    return this.http.get<RoomResponse>(this.apiUrl);
  }

  create(room: Room): Observable<any> {
    return this.http.post(this.apiUrl, room);
  }

  update(id: number, room: Room): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, room);
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}