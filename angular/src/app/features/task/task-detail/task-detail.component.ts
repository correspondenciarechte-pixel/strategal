import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TaskService } from '@app/core/services/task.service';
import { ToastService } from '@app/core/services/toast.service';
import { Task, TaskDocument, TaskRequirement } from '@app/core/models/task.model';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './task-detail.component.html',
  styleUrls: ['./task-detail.component.scss']
})
export class TaskDetailComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  protected readonly task = signal<Task | null>(null);
  protected readonly isLoading = signal<boolean>(true);
  protected readonly isTimerRunning = signal<boolean>(false);
  protected readonly timerTime = signal<string>('00:00');
  protected readonly requirements = signal<TaskRequirement[]>([]);
  protected readonly documents = signal<TaskDocument[]>([]);
  protected readonly expandedInstructions = signal<Set<string>>(new Set(['requisitos']));

  private timerInterval: any;
  private startTime: Date | null = null;

  ngOnInit(): void {
    this.loadTaskDetails();
  }

  private loadTaskDetails(): void {
    const taskId = this.route.snapshot.paramMap.get('id');
    if (!taskId) {
      this.toastService.ShowError('ID de tarea no válido');
      this.router.navigate(['/dashboard']);
      return;
    }

    this.isLoading.set(true);
    this.taskService.getTaskById(+taskId).subscribe({
      next: (task: Task) => {
        this.task.set(task);
        this.requirements.set(task.requirements || []);
        this.documents.set(task.documents || []);

        this.isLoading.set(false);
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Error al cargar la tarea:', error);
        this.toastService.ShowError('Error al cargar los detalles de la tarea');
        this.isLoading.set(false);
        this.cdr.detectChanges();
        this.router.navigate(['/dashboard']);
      }
    });
  }


  protected startTimer(): void {
    if (this.isTimerRunning()) {
      this.stopTimer();
      return;
    }

    this.isTimerRunning.set(true);
    this.startTime = new Date();
    
    this.timerInterval = setInterval(() => {
      if (this.startTime) {
        const elapsed = new Date().getTime() - this.startTime.getTime();
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        this.timerTime.set(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }
    }, 1000);
  }

  protected stopTimer(): void {
    this.isTimerRunning.set(false);
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  protected resetTimer(): void {
    this.stopTimer();
    this.timerTime.set('00:00');
    this.startTime = null;
  }

  protected markAsCompleted(): void {
    const currentTask = this.task();
    if (!currentTask) return;

    this.taskService.updateTask(currentTask.id, { status: 'completed' }).subscribe({
      next: (updatedTask: Task) => {
        this.task.set(updatedTask);
        this.toastService.ShowSuccess('Tarea marcada como completada');
      },
      error: (error: any) => {
        console.error('Error actualizando la tarea:', error);
        this.toastService.ShowError('Error al actualizar la tarea');
      }
    });
  }

  protected uploadFile(requirementId: string, event: Event): void {
    this.toastService.ShowInfo('Funcionalidad de subida de archivos no implementada.');
  }

  protected downloadDocument(document: TaskDocument): void {
    this.toastService.ShowInfo(`Descargando ${document.name}...`);
  }

  protected toggleInstruction(instructionId: string): void {
    const expanded = new Set(this.expandedInstructions());
    if (expanded.has(instructionId)) {
      expanded.delete(instructionId);
    } else {
      expanded.add(instructionId);
    }
    this.expandedInstructions.set(expanded);
  }

  protected isInstructionExpanded(instructionId: string): boolean {
    return this.expandedInstructions().has(instructionId);
  }

  protected formatDate(date: Date | string): string {
    if (!date) return '';
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  }

  protected goBack(): void {
    this.router.navigate(['/dashboard']);
  }

  protected isOverdue(task: Task): boolean {
    if (!task.dueDate || task.status === 'completed') {
      return false;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(task.dueDate) < today;
  }
}
