import { Component, Inject, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { TaskService, EvaluateTaskPayload } from '@app/core/services/task.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-evaluate-task',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './evaluate-task.component.html',
  styleUrls: ['./evaluate-task.component.scss']
})
export class EvaluateTaskComponent {
  private readonly FormBuilder = inject(FormBuilder);
  private readonly TaskService = inject(TaskService);
  
  public EvaluateForm: FormGroup;
  public selectedFiles: File[] = [];
  
  public StatusOptions = [
    { value: 1, viewValue: 'Asignada' },
    { value: 2, viewValue: 'En revisión' },
    { value: 3, viewValue: 'Entregada' },
    { value: 4, viewValue: 'Con Comentarios' },
    { value: 5, viewValue: 'Completada' }
  ];

  constructor(
    public DialogRef: MatDialogRef<EvaluateTaskComponent>,
    @Inject(MAT_DIALOG_DATA) public Data: { taskId: number }
  ) {
    this.EvaluateForm = this.FormBuilder.group({
      statusTaskId: [this.StatusOptions[0].value, Validators.required],
      comments: ['']
    });
  }

  public OnFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFiles = Array.from(input.files);
    }
  }

  public RemoveFile(index: number): void {
    this.selectedFiles.splice(index, 1);
  }

  public OnSubmit(): void {
    if (this.EvaluateForm.invalid) {
      return;
    }

    const FormValue = this.EvaluateForm.value;
    const Payload: EvaluateTaskPayload = {
      ...FormValue,
      statusTaskId: parseInt(FormValue.statusTaskId, 10)
    };

    this.TaskService.EvaluateTask(
      this.Data.taskId, 
      Payload, 
      this.selectedFiles.length > 0 ? this.selectedFiles : undefined
    ).subscribe({
      next: () => {
        this.DialogRef.close(true);
      },
      error: (err) => {
        console.error('Error al actualizar el estado:', err);
      }
    });
  }

  public OnCancel(): void {
    this.DialogRef.close();
  }
}