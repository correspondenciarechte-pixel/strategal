import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';
import { ApiResponse } from '../../../core/models/api-response.model';

interface RoomStats {
  id: number;
  roomName: string;
  roomNumber: number;
  totalCases: number;
  delayedCases: number;
}

@Component({
  selector: 'app-room-stats',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './room-stats.component.html',
  styleUrls: ['./room-stats.component.scss']
})
export class RoomStatsComponent implements OnInit {
  @Input() subjectId!: number;
  
  private readonly apiService = inject(ApiService);
  
  protected readonly rooms = signal<RoomStats[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    if (!this.subjectId) {
      this.error.set('No se proporcionó el ID de la materia');
      this.isLoading.set(false);
      return;
    }
    
    this.loadRoomStats();
  }

  private loadRoomStats(): void {
    this.isLoading.set(true);
    this.error.set('');
    
    this.apiService.Get<RoomStats[]>(`rooms/subject/${this.subjectId}/stats`)
      .subscribe({
        next: (response: ApiResponse<RoomStats[]>) => {
          if (response.success && response.data) {
            this.rooms.set(response.data);
          } else {
            this.rooms.set([]);
          }
          this.isLoading.set(false);
        },
        error: () => {
          this.error.set('Error al cargar las estadísticas de salas');
          this.isLoading.set(false);
        }
      });
  }
}