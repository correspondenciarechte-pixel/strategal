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

  constructor(
    private fb: FormBuilder,
    private roomService: RoomService,
    private subjectService: SubjectService,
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
        this.subjects = response.data || []; 
      },
      error: (err) => console.error('Error cargando materias', err)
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
        },
        error: (err) => {
          console.error(err);
          this.rooms = [];
        }
      });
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
          this.LoadRooms();
          this.CloseModal();
        },
        error: (err: any) => {
          console.error(err);
          this.isLoading = false;
        }
      });
    } else {
      this.roomService.Create(roomData).subscribe({
        next: () => {
          this.LoadRooms();
          this.CloseModal();
        },
        error: (err: any) => {
          console.error(err);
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