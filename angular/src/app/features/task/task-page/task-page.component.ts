import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { Task } from '@app/core/models/task.model';
import { TaskService, TaskFilters } from '@app/core/services/task.service';
import { ToastService } from '@app/core/services/toast.service';
import { AuthService } from '@app/core/services/auth.service';
import { PageHeaderComponent, BreadcrumbItem } from '@app/shared/components/page-header/page-header.component';

@Component({
  selector: 'app-task-page',
  imports: [CommonModule, DatePipe, PageHeaderComponent],
  templateUrl: './task-page.component.html',
  styleUrls: ['./task-page.component.scss']
})
export class TaskPageComponent implements OnInit, OnDestroy {
  private readonly taskService = inject(TaskService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);
  
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<string>();

  protected tasks: Task[] = [];
  protected isLoading: boolean = true;
  protected filteredTasks: Task[] = [];
  protected searchTerm: string = '';
  protected selectedPriority: string = 'all';
  protected selectedStatus: string = 'all';
  
  protected totalTasks: number = 0;
  protected currentPage: number = 1;
  protected tasksPerPage: number = 5;
  protected totalPages: number = 0;

  protected pageTitle = 'Tareas';
  protected pageSubtitle = 'Tareas asignadas por el abogado titular';
  protected breadcrumbs: BreadcrumbItem[] = [
    { label: 'Inicio', route: '/dashboard', isActive: false },
    { label: 'Tareas', isActive: true }
  ];

  protected pageSizeOptions: number[] = [5, 10, 25, 50, 100];

  ngOnInit(): void {
    this.setupSearchDebounce();
    this.LoadTasks();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubject.complete();
  }

   private setupSearchDebounce(): void {
     this.searchSubject
       .pipe(
         debounceTime(1000),
         distinctUntilChanged(),
         takeUntil(this.destroy$)
       )
       .subscribe(searchTerm => {
         this.FilterTasks();
       });
   }

LoadTasks(): void {
  this.isLoading = true;
  this.cdr.detectChanges();

  const filters = this.BuildCurrentFilters();

  this.taskService.GetMyTasksFiltered(filters)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (response) => {
        this.filteredTasks = response.tasks;
        this.totalTasks = response.total;
        this.currentPage = response.page;
        this.totalPages = Math.ceil(response.total / response.limit);
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error loading tasks:', err);
        this.isLoading = false;
        this.toastService.ShowError('No se pudieron cargar las tareas.');
        this.cdr.markForCheck();
      }
    });
}

private BuildCurrentFilters(): TaskFilters {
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
    const task = this.tasks.find(t => t.id === taskId);
    const authorityId = task?.caseFile?.authority?.id;
    const authorityName = task?.caseFile?.authority?.name;
    
    const queryParams: any = {};
    if (authorityId) queryParams.authorityId = authorityId;
    if (authorityName) queryParams.authorityName = authorityName;
    
    this.router.navigate(['/task-detail', taskId], { queryParams });
  }

  FilterTasks(): void {
    this.currentPage = 1;
    this.LoadTasks();
  }

   OnSearchChange(event: Event): void {
     const target = event.target as HTMLInputElement;
     this.searchTerm = target.value;
     this.searchSubject.next(target.value);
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

  GetPriorityClass(priority: any): string {
    const priorityName = priority?.name?.toLowerCase() || priority?.toLowerCase() || '';
    const classMap: { [key: string]: string } = {
      'high': 'priority-high',
      'alta': 'priority-high',
      'urgent': 'priority-high',
      'urgente': 'priority-high',
      'medium': 'priority-medium',
      'media': 'priority-medium',
      'low': 'priority-low',
      'baja': 'priority-low'
    };
    return classMap[priorityName] || '';
  }


  IsTaskCompleted(task: Task): boolean {
    return task.statusTask?.name === 'Completada';
  }

  NeedsMyReview(task: Task): boolean {
    const statusName = task.statusTask?.name;
    const isAssignedByMe = task.assignedBy?.id === Number(this.authService.currentUser()?.id);
    
    return isAssignedByMe && (statusName === 'Entregada' || statusName === 'En revisión');
  }

  GetAssignedByClass(task: Task): string {
    return this.NeedsMyReview(task) ? 'assigned-by-review-needed' : '';
  }


  // ==================== MÉTODOS DE PAGINACIÓN ====================

  GoToFirstPage(): void {
    if (this.currentPage !== 1 && !this.isLoading) {
      this.currentPage = 1;
      this.LoadTasks();
    }
  }


  GoToLastPage(): void {
    if (this.currentPage !== this.totalPages && !this.isLoading) {
      this.currentPage = this.totalPages;
      this.LoadTasks();
    }
  }


  GoToPreviousPage(): void {
    if (this.currentPage > 1 && !this.isLoading) {
      this.currentPage--;
      this.LoadTasks();
    }
  }


  GoToNextPage(): void {
    if (this.currentPage < this.totalPages && !this.isLoading) {
      this.currentPage++;
      this.LoadTasks();
    }
  }


  GoToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage && !this.isLoading) {
      this.currentPage = page;
      this.LoadTasks();
    }
  }

  OnPageSizeChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const newPageSize = parseInt(target.value, 10);
    
    if (newPageSize !== this.tasksPerPage && !this.isLoading) {
      this.tasksPerPage = newPageSize;
      this.currentPage = 1;
      this.LoadTasks();
    }
  }

  /**
   * Genera un array de números de página para mostrar en la paginación
   * Muestra máximo 5 páginas alrededor de la página actual
   */
  GetPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    const halfPages = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, this.currentPage - halfPages);
    let endPage = Math.min(this.totalPages, this.currentPage + halfPages);

    if (this.currentPage <= halfPages) {
      endPage = Math.min(maxPagesToShow, this.totalPages);
    }

    if (this.currentPage > this.totalPages - halfPages) {
      startPage = Math.max(1, this.totalPages - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }


  GetStartIndex(): number {
    return this.totalTasks === 0 ? 0 : (this.currentPage - 1) * this.tasksPerPage + 1;
  }

  GetEndIndex(): number {
    const endIndex = this.currentPage * this.tasksPerPage;
    return Math.min(endIndex, this.totalTasks);
  }

}
