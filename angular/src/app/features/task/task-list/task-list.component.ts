import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule, TitleCasePipe, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Task } from '@app/core/models/task.model';
import { TaskService } from '@app/core/services/task.service';
import { ToastService } from '@app/core/services/toast.service';

@Component({
  selector: 'app-task-list',
  imports: [CommonModule, TitleCasePipe, DatePipe],
  templateUrl: './task-list.component.html',
  styleUrls: ['./task-list.component.scss']
})
export class TaskListComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef)

  protected tasks: Task[] = [];
  protected isLoading: boolean = true;
  protected showingAllTasks: boolean = false

  ngOnInit(): void {
    this.loadTasks();
  }

loadTasks(): void {
  this.isLoading = true;

  this.taskService.getMyTasks().subscribe({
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

  navigateToTask(taskId: number): void {
    this.router.navigate(['../task-detail', taskId]); 
  }

  toggleShowAll(): void {
    this.showingAllTasks = !this.showingAllTasks;
  }
}
