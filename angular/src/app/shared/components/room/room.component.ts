import { DatePipe } from '@angular/common';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RoomService, Room, RoomResponse } from 'src/app/core/services/room.service'; 
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-rooms',
  templateUrl: './room.component.html',
  styleUrls: ['./room.component.scss'],
  imports: [ReactiveFormsModule, DatePipe, CommonModule],
})
export class RoomComponent implements OnInit {
  rooms: Room[] = [];
  isLoading: boolean = true;
  showModal: boolean = false;
  isEditing: boolean = false;
  roomForm: FormGroup;
  submitted: boolean = false;

  constructor(
    private fb: FormBuilder,
    private roomService: RoomService,
    private cdr: ChangeDetectorRef
  ) {
this.roomForm = this.fb.group({
      id: [null],
      roomName: ['', [Validators.required, Validators.minLength(3)]],
      roomNumber: [null, [Validators.required, Validators.min(1)]]
    });
  }

  ngOnInit(): void {
    this.loadRooms();
  }

  loadRooms(): void {
    this.isLoading = true;
    this.cdr.detectChanges();
    this.roomService.getAll()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges(); 
        })
      )
      .subscribe({
        next: (response: RoomResponse) => {
          if (response && response.data && Array.isArray(response.data)) {
            this.rooms = response.data;
          } else {
            this.rooms = [];
          }
        },
      });
  }

  openCreateModal(): void {
    this.isEditing = false;
    this.submitted = false;
    this.roomForm.reset();
    this.showModal = true;
  }

  openEditModal(room: Room): void {
    this.isEditing = true;
    this.submitted = false;
    this.roomForm.patchValue(room);
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  onSubmit(): void {
    this.submitted = true;

    if (this.roomForm.invalid) {
      return;
    }

    const roomData: Room = this.roomForm.value;
    this.isLoading = true;

    if (this.isEditing && roomData.id) {
      this.roomService.update(roomData.id, roomData).subscribe({
        next: () => {
          this.loadRooms();
          this.closeModal();
        },
        error: (err: any) => {
          console.error(err);
          this.isLoading = false;
        }
      });
    } else {
      this.roomService.create(roomData).subscribe({
        next: () => {
          this.loadRooms();
          this.closeModal();
        },
        error: (err: any) => {
          console.error(err);
          this.isLoading = false;
        }
      });
    }
  }

  deleteRoom(id: number | undefined): void {
    if (!id) return;
    
    if (confirm('¿Está seguro de eliminar esta sala?')) {
      this.isLoading = true;
      this.roomService.delete(id).subscribe({
        next: () => {
          this.loadRooms();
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