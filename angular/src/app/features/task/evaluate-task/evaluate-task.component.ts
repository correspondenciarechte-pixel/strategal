import { Component, Inject, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { TaskService, EvaluateTaskPayload } from '@app/core/services/task.service';

@Component({
  selector: 'app-evaluate-task',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './evaluate-task.component.html',
  styleUrls: ['./evaluate-task.component.scss']
})
export class EvaluateTaskComponent {
  private readonly FormBuilder = inject(FormBuilder);
  private readonly TaskService = inject(TaskService);
  
  public EvaluateForm: FormGroup;
  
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

  public OnSubmit(): void {
    if (this.EvaluateForm.invalid) {
      return;
    }

    const FormValue = this.EvaluateForm.value;
    const Payload: EvaluateTaskPayload = {
      ...FormValue,
      statusTaskId: parseInt(FormValue.statusTaskId, 10)
    };

    this.TaskService.EvaluateTask(this.Data.taskId, Payload).subscribe({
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