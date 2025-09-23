import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Task } from '@app/core/models/task.model';
import { TaskService, TaskFilters } from '@app/core/services/task.service';
import { ToastService } from '@app/core/services/toast.service';
import { PageHeaderComponent, BreadcrumbItem } from '@app/shared/components/page-header/page-header.component';

@Component({
  selector: 'app-task-page',
  imports: [CommonModule, DatePipe, PageHeaderComponent],
  templateUrl: './task-page.component.html',
  styleUrls: ['./task-page.component.scss']
})
export class TaskPageComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  protected tasks: Task[] = [];
  protected isLoading: boolean = true;
  protected filteredTasks: Task[] = [];
  protected searchTerm: string = '';
  protected selectedPriority: string = 'all';
  protected selectedStatus: string = 'all';
  
  // Paginación y filtros
  protected totalTasks: number = 0;
  protected currentPage: number = 1;
  protected tasksPerPage: number = 10;

  // Page header configuration
  protected pageTitle = 'Tareas';
  protected pageSubtitle = 'Tareas asignadas por el abogado titular';
  protected breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', route: '/dashboard', isActive: false },
    { label: 'Tareas', isActive: true }
  ];

  ngOnInit(): void {
    this.LoadTasks();
  }

LoadTasks(): void {
  this.isLoading = true;

  const filters = this.buildCurrentFilters();

  this.taskService.GetMyTasksFiltered(filters).subscribe({
    next: (response) => {
      this.filteredTasks = response.tasks;
      this.totalTasks = response.total;
      this.currentPage = response.page;
      this.isLoading = false;
      this.cdr.detectChanges();
    },
    error: (err) => {
      this.isLoading = false;
      this.toastService.ShowError('No se pudieron cargar las tareas.');
    }
  });
}

private buildCurrentFilters(): TaskFilters {
  const filters: TaskFilters = {
    page: this.currentPage,
    limit: this.tasksPerPage,
    sortBy: 'createdAt',
    sortOrder: 'DESC'
  };

  if (this.searchTerm && this.searchTerm.trim()) {
    filters.search = this.searchTerm.trim();
  }

  if (this.selectedPriority && this.selectedPriority !== 'all') {
    filters.priority = this.selectedPriority as any;
  }

  // Mapear el filtro de estado del frontend al backend
  if (this.selectedStatus && this.selectedStatus !== 'all') {
    switch (this.selectedStatus) {
      case 'week':
        filters.dateFilter = 'week';
        break;
      case 'month':
        filters.dateFilter = 'month';
        break;
      case 'all_time':
        filters.dateFilter = 'all_time';
        break;
      default:
        filters.dateFilter = 'last_15_days';
        break;
    }
  }

  return filters;
}

  NavigateToTask(taskId: number): void {
    this.router.navigate(['/task-detail', taskId]);
  }

  FilterTasks(): void {
    this.currentPage = 1; // Resetear a la primera página cuando se filtren
    this.LoadTasks(); // Recargar con los nuevos filtros
  }

  OnSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm = target.value;
    this.FilterTasks();
  }

  OnPriorityChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedPriority = target.value;
    this.FilterTasks();
  }

  OnStatusChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedStatus = target.value;
    this.FilterTasks();
  }

  GoBack(): void {
    this.router.navigate(['/dashboard']);
  }

  getPriorityLabel(priority: string): string {
    const labels: { [key: string]: string } = {
      'high': 'Alta',
      'medium': 'Media', 
      'low': 'Baja'
    };
    return labels[priority] || priority;
  }

  getAuthorityFromModule(module: string | undefined): string {
    if (!module) return 'GENERAL';
    
    const authorities: { [key: string]: string } = {
      'ELITE': 'TJAJAL',
      'Contratos NBNL': 'TFJA',
      'IXCUINTLA': 'IMPI'
    };
    
    return authorities[module] || 'GENERAL';
  }
}
