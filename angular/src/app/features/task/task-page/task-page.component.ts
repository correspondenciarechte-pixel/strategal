import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { Task } from '@app/core/models/task.model';
import { TaskService, TaskFilters } from '@app/core/services/task.service';
import { ToastService } from '@app/core/services/toast.service';
import { AuthService } from '@app/core/services/auth.service';
import { ApiService } from '@app/core/services/api.service';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';
import { TaskcardComponent } from '@app/shared/components/taskcard/taskcard.component';
import { TaskTemplate } from '@app/shared/components/task-template/task-template.component';

@Component({
  selector: 'app-task-page',
  imports: [CommonModule, DatePipe, PageHeaderComponent, BreadcrumbComponent, TaskcardComponent, PageContainerComponent],
  templateUrl: './task-page.component.html',
  styleUrls: ['./task-page.component.scss']
})
export class TaskPageComponent implements OnInit, OnDestroy {
  private readonly taskService = inject(TaskService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);
  private readonly apiService = inject(ApiService);
  
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<string>();

  // Vista actual: 'tareas' o 'plantillas'
  protected currentView: 'tareas' | 'plantillas' = 'tareas';
  
  // Datos de tareas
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

  // Datos de plantillas
  protected templates: TaskTemplate[] = [];
  protected filteredTemplates: TaskTemplate[] = [];
  protected isLoadingTemplates: boolean = false;
  protected templateSearchTerm: string = '';
  protected selectedFilter: string = 'Todos';
  protected selectedDays: string = 'Últimos 15 días';
  
  // Paginación de plantillas
  protected currentPageTemplates: number = 1;
  protected templatesPerPage: number = 5;
  protected totalPagesTemplates: number = 0;
  protected totalTemplates: number = 0;
  protected paginatedTemplates: TaskTemplate[] = [];

  // Modales
  protected showCreateTaskModal: boolean = false;
  protected showCreateTemplateModal: boolean = false;
  protected showUtilizarModal: boolean = false;
  protected selectedTemplateForUse?: TaskTemplate;
  protected templateData?: TaskTemplate;

  protected pageTitle = 'Tareas';
  protected pageSubtitle = 'Tareas asignadas por el abogado titular';

  protected pageSizeOptions: number[] = [5, 10, 25, 50, 100];
  
  // Verificar si el usuario puede ver plantillas
  protected get canViewTemplates(): boolean {
    const role = this.authService.userRole();
    return role === 'Abogado' || role === 'Socio' || role === 'Gerente';
  }

  protected get canCreateTasks(): boolean {
    const role = this.authService.userRole();
    return role !== 'Auxiliar jurídico';
  }

  ngOnInit(): void {
    this.setupSearchDebounce();
    if (this.currentView === 'tareas') {
      this.LoadTasks();
    } else if (this.canViewTemplates) {
      this.LoadTemplates();
    }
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

  // ==================== MÉTODOS DE VISTA ====================
  
  OnViewChange(view: 'tareas' | 'plantillas'): void {
    if (view === 'plantillas' && !this.canViewTemplates) {
      this.toastService.ShowError('No tienes permisos para ver plantillas');
      return;
    }
    
    this.currentView = view;
    this.UpdatePageTitle();
    
    if (view === 'tareas') {
      this.LoadTasks();
    } else {
      this.currentPageTemplates = 1; 
      this.LoadTemplates();
    }
  }

  private UpdatePageTitle(): void {
    if (this.currentView === 'tareas') {
      this.pageTitle = 'Tareas';
      this.pageSubtitle = 'Tareas asignadas por el abogado titular';
    } else {
      this.pageTitle = 'Plantillas';
      this.pageSubtitle = 'Plantillas creadas para la asignación de tareas';
    }
  }

  // ==================== MÉTODOS DE PLANTILLAS ====================

  LoadTemplates(): void {
    this.isLoadingTemplates = true;
    const lastDays = this.GetLastDaysFromFilter();
    const params = lastDays ? { lastDays: lastDays.toString() } : {};

    this.apiService.Get<TaskTemplate[]>('task-templates', params).subscribe({
      next: (res: any) => {
        const innerResponse = res.data;
        this.templates = (innerResponse && innerResponse.success) ? innerResponse.data || [] : [];
        this.ApplyTemplateFilters();
        this.isLoadingTemplates = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.templates = [];
        this.filteredTemplates = [];
        this.paginatedTemplates = [];
        this.totalTemplates = 0;
        this.totalPagesTemplates = 0;
        this.isLoadingTemplates = false;
        this.cdr.markForCheck();
      }
    });
  }

  private GetLastDaysFromFilter(): number | null {
    switch (this.selectedDays) {
      case 'Últimos 7 días':
        return 7;
      case 'Últimos 15 días':
        return 15;
      case 'Últimos 30 días':
        return 30;
      default:
        return null;
    }
  }

  ApplyTemplateFilters(): void {
    let result = [...this.templates];

    if (this.templateSearchTerm.trim()) {
      const searchLower = this.templateSearchTerm.toLowerCase().trim();
      result = result.filter(template => 
        template.name.toLowerCase().includes(searchLower)
      );
    }

    this.filteredTemplates = result;
    this.totalTemplates = result.length;
    this.totalPagesTemplates = Math.ceil(this.totalTemplates / this.templatesPerPage);
    
    // Aplicar paginación
    this.ApplyTemplatePagination();
  }
  
  private ApplyTemplatePagination(): void {
    const startIndex = (this.currentPageTemplates - 1) * this.templatesPerPage;
    const endIndex = startIndex + this.templatesPerPage;
    this.paginatedTemplates = this.filteredTemplates.slice(startIndex, endIndex);
  }

  OnTemplateSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.templateSearchTerm = target.value;
    this.currentPageTemplates = 1; // Reset a la primera página al buscar
    this.ApplyTemplateFilters();
  }

  OnTemplateFilterChange(event?: Event): void {
    if (event) {
      const target = event.target as HTMLSelectElement;
      if (target) {
        this.selectedDays = target.value;
      }
    }
    this.currentPageTemplates = 1; // Reset a la primera página al cambiar filtro
    this.LoadTemplates();
  }

  // ==================== MÉTODOS DE PAGINACIÓN DE PLANTILLAS ====================

  GoToFirstPageTemplates(): void {
    if (this.currentPageTemplates > 1 && !this.isLoadingTemplates) {
      this.currentPageTemplates = 1;
      this.ApplyTemplatePagination();
    }
  }

  GoToPreviousPageTemplates(): void {
    if (this.currentPageTemplates > 1 && !this.isLoadingTemplates) {
      this.currentPageTemplates--;
      this.ApplyTemplatePagination();
    }
  }

  GoToNextPageTemplates(): void {
    if (this.currentPageTemplates < this.totalPagesTemplates && !this.isLoadingTemplates) {
      this.currentPageTemplates++;
      this.ApplyTemplatePagination();
    }
  }

  GoToLastPageTemplates(): void {
    if (this.currentPageTemplates < this.totalPagesTemplates && !this.isLoadingTemplates) {
      this.currentPageTemplates = this.totalPagesTemplates;
      this.ApplyTemplatePagination();
    }
  }

  GoToPageTemplates(page: number): void {
    if (page >= 1 && page <= this.totalPagesTemplates && page !== this.currentPageTemplates && !this.isLoadingTemplates) {
      this.currentPageTemplates = page;
      this.ApplyTemplatePagination();
    }
  }

  OnTemplatePageSizeChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const newPageSize = parseInt(target.value, 10);
    
    if (newPageSize !== this.templatesPerPage && !this.isLoadingTemplates) {
      this.templatesPerPage = newPageSize;
      this.currentPageTemplates = 1;
      this.ApplyTemplateFilters();
    }
  }

  GetTemplatePageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    const halfPages = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, this.currentPageTemplates - halfPages);
    let endPage = Math.min(this.totalPagesTemplates, this.currentPageTemplates + halfPages);

    if (this.currentPageTemplates <= halfPages) {
      endPage = Math.min(maxPagesToShow, this.totalPagesTemplates);
    }

    if (this.currentPageTemplates > this.totalPagesTemplates - halfPages) {
      startPage = Math.max(1, this.totalPagesTemplates - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  GetTemplateStartIndex(): number {
    return this.totalTemplates === 0 ? 0 : (this.currentPageTemplates - 1) * this.templatesPerPage + 1;
  }

  GetTemplateEndIndex(): number {
    const endIndex = this.currentPageTemplates * this.templatesPerPage;
    return Math.min(endIndex, this.totalTemplates);
  }

  OnCreateTask(): void {
    if (!this.canCreateTasks) {
      this.toastService.ShowError('No tienes permisos para crear tareas.');
      return;
    }
    this.showCreateTaskModal = true;
  }

  OnCreateTemplate(): void {
    this.showCreateTemplateModal = true;
    // Reset template data to create new
    this.templateData = undefined;
  }

  OnTaskCreated(taskData: any): void {
    this.showCreateTaskModal = false;
    if (taskData) {
      this.toastService.ShowSuccess('Tarea creada exitosamente');
      this.LoadTasks();
    }
  }

  OnTaskCancelled(): void {
    this.showCreateTaskModal = false;
  }

  OnTemplateCreated(templateData: any): void {
    this.showCreateTemplateModal = false;
    
    if (templateData) {
      // Determinar si fue creación o edición antes de limpiar templateData
      const wasEditing = this.templateData?.id !== undefined;
      const message = wasEditing ? 'Plantilla actualizada exitosamente' : 'Plantilla creada exitosamente';
      this.toastService.ShowSuccess(message);
      this.LoadTemplates();
    }
    
    this.templateData = undefined;
  }

  OnTemplateCancelled(): void {
    this.showCreateTemplateModal = false;
  }

  UseTemplate(template: TaskTemplate): void {
    if (template.taskData) {
      try {
        (template as any).parsedTaskData = JSON.parse(template.taskData);
      } catch (e) {
        console.error('Error parsing taskData:', e);
      }
    }
    
    this.selectedTemplateForUse = template;
    this.showUtilizarModal = true;
  }

  CloseUtilizarModal(): void {
    this.showUtilizarModal = false;
    this.selectedTemplateForUse = undefined;
  }

  OnTaskCreatedFromTemplate(taskData: any): void {
    this.showUtilizarModal = false;
    this.selectedTemplateForUse = undefined;
    if (taskData) {
      this.toastService.ShowSuccess('Tarea creada exitosamente desde plantilla');
      this.LoadTasks();
      this.currentView = 'tareas';
    }
    this.UpdatePageTitle();
  }

  EditTemplate(templateId: number): void {
    // Buscar la plantilla en el array local
    const template = this.templates.find(t => t.id === templateId);
    if (!template) {
      // Si no está en el array local, cargar desde el API
      this.apiService.Get<TaskTemplate>(`task-templates/${templateId}`).subscribe({
        next: (response: any) => {
          const innerResponse = response?.data;
          if (innerResponse?.success && innerResponse.data) {
            this.OpenEditModal(innerResponse.data);
          } else {
            this.toastService.ShowError('No se pudo cargar la plantilla para editar');
          }
        },
        error: () => {
          this.toastService.ShowError('Error al cargar la plantilla');
        }
      });
      return;
    }
    
    // Si está en el array local, cargar datos completos desde el API
    this.apiService.Get<TaskTemplate>(`task-templates/${templateId}`).subscribe({
      next: (response: any) => {
        const innerResponse = response?.data;
        if (innerResponse?.success && innerResponse.data) {
          this.OpenEditModal(innerResponse.data);
        } else {
          // Si falla, intentar con los datos locales
          this.OpenEditModal(template);
        }
      },
      error: () => {
        // Si falla, intentar con los datos locales
        this.OpenEditModal(template);
      }
    });
  }

  private OpenEditModal(template: TaskTemplate): void {
    // Parsear taskData si existe
    if (template.taskData) {
      try {
        (template as any).parsedTaskData = JSON.parse(template.taskData);
      } catch (e) {
        console.error('Error parsing taskData:', e);
      }
    }
    
    // Establecer los datos de la plantilla y abrir el modal
    this.templateData = template;
    this.showCreateTemplateModal = true;
    this.cdr.detectChanges();
  }

  DeleteTemplate(templateId: number): void {
    if (!confirm('¿Seguro que deseas eliminar esta plantilla?')) return;

    this.apiService.Delete<null>(`task-templates/${templateId}`).subscribe({
      next: (res: any) => {
        const innerResponse = res.data;
        if (innerResponse?.success) {
          this.templates = this.templates.filter(t => t.id !== templateId);
          this.ApplyTemplateFilters();
          this.toastService.ShowSuccess('Plantilla eliminada exitosamente');
          this.cdr.markForCheck();
        } else {
          this.toastService.ShowError('Error al eliminar la plantilla');
        }
      },
      error: () => {
        this.toastService.ShowError('Error al eliminar la plantilla');
      }
    });
  }

  get ResultCount(): number {
    return this.currentView === 'tareas' ? this.totalTasks : this.filteredTemplates.length;
  }
}
