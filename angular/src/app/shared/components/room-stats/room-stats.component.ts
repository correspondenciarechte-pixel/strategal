import { Component, Input, OnInit, inject, signal, computed, ViewChild, ElementRef, AfterViewInit, ChangeDetectorRef } from '@angular/core';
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
export class RoomStatsComponent implements OnInit, AfterViewInit {
  @Input() subjectId!: number;
  @ViewChild('roomsRow', { static: false }) roomsRow!: ElementRef<HTMLDivElement>;
  
  private readonly apiService = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  
  protected readonly rooms = signal<RoomStats[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly error = signal('');
  protected readonly scrollLeft = signal(0);
  protected readonly scrollWidth = signal(0);
  protected readonly clientWidth = signal(0);
  
  protected readonly showNavigation = computed(() => {
    return this.rooms().length > 6;
  });
  
  protected readonly canGoPrevious = computed(() => {
    return this.scrollLeft() > 0;
  });

  protected readonly canGoNext = computed(() => {
    const scrollLeft = this.scrollLeft();
    const scrollWidth = this.scrollWidth();
    const clientWidth = this.clientWidth();
    return scrollLeft < (scrollWidth - clientWidth - 1);
  });

  ngOnInit(): void {
    if (!this.subjectId) {
      this.error.set('No se proporcionó el ID de la materia');
      this.isLoading.set(false);
      return;
    }
    
    this.LoadRoomStats();
  }

  ngAfterViewInit(): void {
    // Verificar el scroll después de que la vista se inicialice
    setTimeout(() => {
      this.updateScrollState();
    }, 100);
  }

  protected goToPrevious(): void {
    const row = this.roomsRow?.nativeElement;
    if (row) {
      const cardWidth = row.children[0]?.clientWidth || 0;
      const gap = 12; // 0.75rem = 12px aproximadamente
      const scrollAmount = (cardWidth + gap) * 6; // Desplazar 6 salas
      row.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
      setTimeout(() => this.updateScrollState(), 300);
    }
  }

  protected goToNext(): void {
    const row = this.roomsRow?.nativeElement;
    if (row) {
      const cardWidth = row.children[0]?.clientWidth || 0;
      const gap = 12; // 0.75rem = 12px aproximadamente
      const scrollAmount = (cardWidth + gap) * 6; // Desplazar 6 salas
      row.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(() => this.updateScrollState(), 300);
    }
  }

  protected updateScrollButtons(): void {
    this.updateScrollState();
  }

  protected updateScrollState(): void {
    const row = this.roomsRow?.nativeElement;
    if (row) {
      this.scrollLeft.set(row.scrollLeft);
      this.scrollWidth.set(row.scrollWidth);
      this.clientWidth.set(row.clientWidth);
      this.cdr.detectChanges();
    }
  }

  private LoadRoomStats(): void {
    this.isLoading.set(true);
    this.error.set('');
    
    this.apiService.Get<RoomStats[]>(`rooms/subject/${this.subjectId}/stats`)
      .subscribe({
        next: (response: ApiResponse<RoomStats[]>) => {
          if (response.success && response.data) {
            this.rooms.set(response.data);
            // Esperar a que la vista se actualice y luego actualizar el estado del scroll
            setTimeout(() => {
              this.updateScrollState();
            }, 100);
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