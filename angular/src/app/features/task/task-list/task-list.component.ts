import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Task } from '@app/core/models/task.model';
import { TaskService } from '@app/core/services/task.service';
import { ToastService } from '@app/core/services/toast.service';
import { AuthService } from '@app/core/services/auth.service';

@Component({
  selector: 'app-task-list',
  imports: [CommonModule, DatePipe],
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.scss']
})
export class TaskListComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  protected readonly authService = inject(AuthService);

  protected tasks: Task[] = [];
  protected isLoading: boolean = true;
  protected showingAllTasks: boolean = false;

  private static readonly TASK_STATUS = {
    ASIGNADA: 'Asignada',
    EN_REVISION: 'En revisión',
    ENTREGADA: 'Entregada',
    CON_COMENTARIOS: 'Con Comentarios',
    COMPLETADA: 'Completada'
  } as const;

  ngOnInit(): void {
    this.LoadTasks();
  }

 public LoadTasks(): void {
  this.isLoading = true;

  this.taskService.GetMyTasks().subscribe({
    next: (tasks) => {
      this.tasks = tasks;
      this.isLoading = false;
      this.cdr.detectChanges();
    },
    error: (err) => {
      this.isLoading = false;
      this.toastService.ShowError('No se pudieron cargar las tareas.');
    },
    complete: () => {
    }
  });
}

  NavigateToTask(taskId: number): void {
    const task = this.tasks.find(t => t.id === taskId);
    const authorityId = task?.caseFile?.authority?.id;
    const authorityName = task?.caseFile?.authority?.name;
    
    const queryParams: any = {};
    if (authorityId) queryParams.authorityId = authorityId;
    if (authorityName) queryParams.authorityName = authorityName;
    
    this.router.navigate(['../task-detail', taskId], { queryParams }); 
  }

  ToggleShowAll(): void {
    this.showingAllTasks = !this.showingAllTasks;
  }

  ViewAllTasks(): void {
    this.router.navigate(['/tasks']); 
  }


  protected ShouldShowReviewPill(task: Task): boolean {
    const currentUserId = Number(this.authService.currentUser()?.id);
    const isAssignedByCurrentUser = currentUserId === task.assignedBy?.id;
    const isInReviewStatus = task.statusTask?.name === TaskListComponent.TASK_STATUS.EN_REVISION || task.statusTask?.name === TaskListComponent.TASK_STATUS.ENTREGADA;
    
    return Boolean(isAssignedByCurrentUser && isInReviewStatus);
  }


  protected ShouldShowAssignedPill(task: Task): boolean {
    return task.statusTask?.name === TaskListComponent.TASK_STATUS.ASIGNADA;
  }

  protected IsAssignedToCurrentUser(task: Task): boolean {
    const currentUserId = Number(this.authService.currentUser()?.id);
    return currentUserId === task.assignedTo?.id;
  }
}
