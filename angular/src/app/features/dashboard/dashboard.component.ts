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
        this.taskService.getMyTasks().subscribe({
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

    protected GetPriorityColor(priority: string): string {
        switch (priority.toLowerCase()) {
            case 'alta':
                return 'danger';
            case 'media':
                return 'warning';
            case 'baja':
                return 'success';
            default:
                return 'secondary';
        }
    }

    protected GetStatusColor(status: string): string {
        switch (status.toLowerCase()) {
            case 'completada':
                return 'success';
            case 'en_progreso':
                return 'primary';
            case 'pendiente':
                return 'warning';
            case 'cancelada':
                return 'danger';
            default:
                return 'secondary';
        }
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

    protected FormatDate(date: Date | string): string {
        const dateObj = typeof date === 'string' ? new Date(date) : date;
        return dateObj.toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }

    protected IsOverdue(task: Task): boolean {
        if (!task.dueDate || task.status === 'completed') {
            return false;
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return new Date(task.dueDate) < today;
    }


   
    protected NavigateToTask(taskId: number): void {
        this.router.navigate(['/tarea', taskId]);
    }
} 