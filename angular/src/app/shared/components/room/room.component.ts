import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common'; 
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { RoomService, Room} from 'src/app/core/services/room.service'; 
import { BreadcrumbComponent } from 'src/app/shared/components/breadcrumb/breadcrumb.component';
import { PageHeaderComponent } from '../page-header/page-header.component';
import { PageContainerComponent } from '../page-container/page-container.component';
import { ApiResponse } from '@app/core/models/api-response.model';
import { SubjectService, Subject } from 'src/app/core/services/subject.service';
import { ToastService } from 'src/app/core/services/toast.service';

@Component({
  selector: 'app-rooms',
  templateUrl: './room.component.html',
  styleUrls: ['./room.component.scss'],
  imports: [
    ReactiveFormsModule,
    BreadcrumbComponent,
    CommonModule,
    PageHeaderComponent, 
    PageContainerComponent,
  ],
})
export class RoomComponent implements OnInit {
  rooms: Room[] = [];
  subjects: Subject[] = [];
  isLoading: boolean = true;
  showModal: boolean = false;
  isEditing: boolean = false;
  roomForm: FormGroup;
  submitted: boolean = false;
  searchTerm: string = '';
  selectedSubjectId: number | null = null;
  currentPage: number = 1;
  pageSize: number = 10;

  constructor(
    private fb: FormBuilder,
    private roomService: RoomService,
    private subjectService: SubjectService,
    private toastService: ToastService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {
this.roomForm = this.fb.group({
      id: [null],
      roomName: ['', [Validators.required, Validators.minLength(3)]],
      roomNumber: [null, [Validators.required, Validators.min(1)]],
      subjectId: [null, [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.LoadRooms();
    this.LoadSubjects();
  }

  LoadSubjects(): void {
    this.subjectService.GetAll().subscribe({
      next: (response: any) => {
        const data = response?.data?.data ?? response?.data ?? [];
        this.subjects = Array.isArray(data) ? data : [];
      },
      error: (err) => {
        console.error('Error cargando materias', err);
        this.subjects = [];
      }
    });
  }

  LoadRooms(): void {
    this.isLoading = true;
    this.cdr.detectChanges();
    this.roomService.GetAll()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response: ApiResponse<Room[]>) => {
          if (response && response.data && Array.isArray(response.data)) {
            this.rooms = response.data;
          } else {
            this.rooms = [];
          }
          this.currentPage = 1;
        },
        error: (err) => {
          console.error(err);
          this.rooms = [];
        }
      });
  }
  OnSearchChange(term: string): void {
    this.searchTerm = term.trim().toLowerCase();
    this.currentPage = 1;
  }

  OnSubjectFilterChange(subjectId: string): void {
    const parsed = Number(subjectId);
    this.selectedSubjectId = isNaN(parsed) || parsed === 0 ? null : parsed;
    this.currentPage = 1;
  }

  ChangePage(page: number): void {
    const totalPages = this.TotalPages;
    if (page < 1 || page > totalPages) return;
    this.currentPage = page;
  }

  get FilteredRooms(): Room[] {
    let filtered = [...this.rooms];

    if (this.searchTerm) {
      filtered = filtered.filter((room) => {
        const name = room.roomName?.toLowerCase() || '';
        const number = room.roomNumber?.toString() || '';
        const subjectName = room.subject?.name?.toLowerCase() || '';

        return (
          name.includes(this.searchTerm) ||
          number.includes(this.searchTerm) ||
          subjectName.includes(this.searchTerm)
        );
      });
    }

    if (this.selectedSubjectId) {
      filtered = filtered.filter(
        (room) => room.subjectId === this.selectedSubjectId || room.subject?.id === this.selectedSubjectId
      );
    }

    return filtered;
  }

  get PaginatedRooms(): Room[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.FilteredRooms.slice(start, start + this.pageSize);
  }

  get TotalPages(): number {
    return Math.max(1, Math.ceil(this.FilteredRooms.length / this.pageSize));
  }

  GetPageNumbers(): number[] {
    const pages: number[] = [];
    const totalPages = this.TotalPages;
    const maxPagesToShow = 5;
    const halfPages = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, this.currentPage - halfPages);
    let endPage = Math.min(totalPages, this.currentPage + halfPages);

    if (this.currentPage <= halfPages) {
      endPage = Math.min(maxPagesToShow, totalPages);
    }

    if (this.currentPage > totalPages - halfPages) {
      startPage = Math.max(1, totalPages - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  get PageStart(): number {
    if (this.FilteredRooms.length === 0) {
      return 0;
    }
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get PageEnd(): number {
    if (this.FilteredRooms.length === 0) {
      return 0;
    }
    const candidate = this.currentPage * this.pageSize;
    return candidate > this.FilteredRooms.length
      ? this.FilteredRooms.length
      : candidate;
  }

  OpenCreateModal(): void {
    this.isEditing = false;
    this.submitted = false;
    this.roomForm.reset();
    this.showModal = true;
  }

  OpenEditModal(room: Room): void {
    this.isEditing = true;
    this.submitted = false;
    const formData = {
        ...room,
        subjectId: room.subject?.id 
    };
    this.roomForm.patchValue(formData);
    this.showModal = true;
  }
  CloseModal(): void {
    this.showModal = false;
  }

  OnSubmit(): void {
    this.submitted = true;

    if (this.roomForm.invalid) {
      return;
    }

    const roomData: Room = this.roomForm.value;
    this.isLoading = true;

    if (this.isEditing && roomData.id) {
      this.roomService.Update(roomData.id, roomData).subscribe({
        next: () => {
          this.toastService.ShowSuccess('Sala actualizada correctamente', 'Éxito');
          this.LoadRooms();
          this.CloseModal();
        },
        error: (err: any) => {
          console.error(err);
          const message = err?.error?.message || 'Error al actualizar la sala';
          this.toastService.ShowError(message, 'Error');
          this.isLoading = false;
        }
      });
    } else {
      this.roomService.Create(roomData).subscribe({
        next: () => {
          this.toastService.ShowSuccess('Sala creada correctamente', 'Éxito');
          this.LoadRooms();
          this.CloseModal();
        },
        error: (err: any) => {
          console.error(err);
          const message = err?.error?.message || 'Error al crear la sala';
          this.toastService.ShowError(message, 'Error');
          this.isLoading = false;
        }
      });
    }
  }

  DeleteRoom(id: number | undefined): void {
    if (!id) return;
    const message = '⚠️ ADVERTENCIA:\n\nAl eliminar esta sala, los expedientes que se encuentran en ella NO se moverán automáticamente a otra sala.\n\nSerá responsabilidad de los administradores reasignarlos manualmente.\n\n¿Deseas continuar?';
    
    if (confirm(message)) {
      this.isLoading = true;
      this.roomService.Delete(id).subscribe({
        next: () => {
          this.LoadRooms();
        },
        error: (err: any) => {
          console.error(err);
          this.isLoading = false;
        }
      });
    }
  }

  get f() {
    return this.roomForm.controls;
  }
}