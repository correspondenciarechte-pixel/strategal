import { CommonModule, TitleCasePipe } from '@angular/common';
import { Component, computed, inject, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { ToastService } from '@app/core/services/toast.service';
import { RoleBadgeComponent } from '@app/shared/components/role-badge/role-badge.component';
import { TaskService } from '@app/core/services/task.service';
import { Task } from '@app/core/models/task.model';
import { TaskListComponent } from '../task/task-list/task-list.component';

@Component({
    selector: 'app-dashboard',
    imports: [CommonModule, RoleBadgeComponent, TitleCasePipe, TaskListComponent, RouterModule],
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {

    private readonly toastService = inject(ToastService);
    private readonly taskService = inject(TaskService);
    private readonly router = inject(Router);

    protected recentTasks: Task[] = [];
    protected isLoadingTasks: boolean = true;    

  
    

    ngOnInit(): void {
        this.GetRecentTasks();
      }

    protected GetRecentTasks(): void {
        this.isLoadingTasks = true;
        this.taskService.GetMyTasks().subscribe({
            next: (tasks: Task[]) => {
                this.recentTasks = tasks;
                this.isLoadingTasks = false;
            },
            error: (err: any) => {
                console.error('Error fetching tasks', err);
                this.isLoadingTasks = false;
                this.toastService.ShowError('No se pudieron cargar las tareas recientes.');
            }
        });
    }  



    protected GetStatusIcon(status: string): string {
        switch (status.toLowerCase()) {
            case 'completada':
                return 'bi-check-circle';
            case 'en_progreso':
                return 'bi-arrow-clockwise';
            case 'pendiente':
                return 'bi-clock';
            case 'cancelada':
                return 'bi-x-circle';
            default:
                return 'bi-question-circle';
        }
    }

   
    protected NavigateToTask(taskId: number): void {
        this.router.navigate(['/tarea', taskId]);
    }
} 