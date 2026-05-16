import { DatePipe, CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '@app/core/services/api.service';
import { PageHeaderComponent } from '../page-header/page-header.component';
import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '../page-container/page-container.component';
import { TaskcardComponent } from '../taskcard/taskcard.component';
import { ToastService } from '@app/core/services/toast.service';


export interface TaskTemplate {
  id: number;
  name: string;
  authority: string;
  subject: string;
  description: string;
  createdAt: string;
  parsedTaskData?: any;
  taskData?: string;
  documentLinks?: Array<{
    url: string;
    fileName: string;
    label: string;
  }>;
  policyDocumentLink?: {
    url: string;
    fileName: string;
    label: string;
  } | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message: string;
  error?: string;
}

@Component({
  selector: 'app-task-template',
  imports: [DatePipe, CommonModule, FormsModule, PageHeaderComponent, BreadcrumbComponent, PageContainerComponent, TaskcardComponent],
  templateUrl: './task-template.component.html',
  styleUrls: ['./task-template.component.scss'],
  standalone: true,
})
export class TaskTemplateComponent implements OnInit {

  showUtilizarModal = false;
  selectedTemplateForUse?: TaskTemplate;

  templates: TaskTemplate[] = [];
  filteredTemplates: TaskTemplate[] = [];
  loading = true;
  searchTerm = '';
  selectedFilter = 'Prediseñados';
  selectedDays = 'Todos';

  filterOptions = ['Prediseñados', 'Todos'];
  daysOptions = ['Todos', 'Últimos 7 días', 'Últimos 15 días', 'Últimos 30 días'];

  showCreateForm = false;
  isEditing = false;
  editingTemplateId: number | null = null;
  private isProcessingClick = false;

  formData = {
    name: '',
    authority: '',
    subject: '',
    description: ''
  };

  protected subjects: Array<{ id: number; name: string }> = [];
  protected authorities: Array<{ id: number; name: string }> = [];
  protected selectedSubjectId: number | null = null;

  private pendingTemplateId: number | null = null;

  constructor(private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService) { }

  ngOnInit(): void {
    this.LoadTemplates();
    this.LoadSubjects();
  }

  LoadTemplates(lastDays?: number): void {
    this.loading = true;
    const params = lastDays ? { lastDays: lastDays.toString() } : {};

    this.apiService.Get<TaskTemplate[]>('task-templates', params).subscribe({
      next: (res: any) => {
        const innerResponse = res.data;
        this.templates = (innerResponse && innerResponse.success) ? innerResponse.data || [] : [];
        this.ApplyFilters();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.templates = [];
        this.filteredTemplates = [];
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private LoadSubjects(): void {
    this.apiService.Get<Array<{ id: number; name: string }>>('subjects/GetAllSubjects').subscribe({
      next: (response: any) => {
        const data = response?.data?.data ?? response?.data ?? [];
        this.subjects = Array.isArray(data) ? data : [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.subjects = [];
        this.cdr.detectChanges();
      }
    });
  }

  protected OnSubjectChange(): void {
    if (!this.selectedSubjectId) {
      this.formData.subject = '';
      this.authorities = [];
      return;
    }

    const subject = this.subjects.find(s => s.id === this.selectedSubjectId);
    this.formData.subject = subject?.name ?? '';

    this.apiService.Get<Array<{ id: number; name: string }>>(`Authorities/GetAllAuthoritiesBySubjectId/${this.selectedSubjectId}`).subscribe({
      next: (response: any) => {
        const data = response?.data?.data ?? response?.data ?? [];
        this.authorities = Array.isArray(data) ? data : [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.authorities = [];
        this.cdr.detectChanges();
      }
    });
  }

  protected OnAuthorityChange(authorityId: string | number): void {
    const id = Number(authorityId);
    const authority = this.authorities.find(a => a.id === id);
    this.formData.authority = authority?.name ?? '';
  }

  OnSearchChange(): void {
    this.ApplyFilters();
  }

  private ApplyFilters(): void {
    let result = [...this.templates];

    if (this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase().trim();
      result = result.filter(template =>
        template.name.toLowerCase().includes(searchLower)
      );
    }

    this.filteredTemplates = result;
    this.cdr.detectChanges();
  }

  DeleteTemplate(id: number): void {
    if (!confirm('¿Seguro que deseas eliminar esta plantilla?')) return;

    this.apiService.Delete<null>(`task-templates/${id}`).subscribe({
      next: (res: any) => {
        const innerResponse = res.data;
        if (innerResponse?.success) {
          this.templates = this.templates.filter(t => t.id !== id);
          this.ApplyFilters();
          this.cdr.detectChanges();
        } else {
          alert('Error al eliminar la plantilla: ' + (innerResponse?.message || 'Error desconocido'));
        }
      },
      error: () => {
        alert('Error al eliminar la plantilla. Por favor intenta de nuevo. ');
      }
    });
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
    this.cdr.detectChanges();
  }

  CloseUtilizarModal(): void {
    this.showUtilizarModal = false;
    this.selectedTemplateForUse = undefined;
    this.cdr.detectChanges();
  }

  OnTaskCreatedFromUtilizar(taskData: any): void {
    console.log('Tarea creada desde Utilizar:', taskData);
    this.showUtilizarModal = false;
    this.selectedTemplateForUse = undefined;
    if (taskData) {
      this.toastService.ShowSuccess('Tarea creada exitosamente desde plantilla');
    }
    this.cdr.detectChanges();
  }

  async CreateTaskTemplate(): Promise<void> {
    if (this.isProcessingClick || this.showCreateForm) return;

    this.isProcessingClick = true;
    try {
      this.ResetForm();
      await new Promise(resolve => setTimeout(resolve, 10));
      this.showCreateForm = true;
      this.cdr.detectChanges();
    } finally {
      setTimeout(() => { this.isProcessingClick = false; }, 100);
    }
  }

  EditTemplate(id: number): void {
    const template = this.templates.find(t => t.id === id);
    if (!template) return;

    this.isEditing = true;
    this.editingTemplateId = id;
    this.formData = {
      name: template.name,
      authority: template.authority,
      subject: template.subject,
      description: template.description

    };
    this.showCreateForm = true;
    this.cdr.detectChanges();

  }

  selectedTemplateForTask?: TaskTemplate;
  showTaskForm = false;
  showTaskFormModal = false;
  templateForTask?: TaskTemplate;


  SaveTemplate(): void {
    if (!this.IsFormValid()) return;

    if (this.isEditing && this.editingTemplateId) {
      this.UpdateTemplate();
    } else {
      this.CreateTemplate();
    }
  }

  private IsFormValid(): boolean {
    return !!(this.formData.name?.trim() &&
      this.formData.authority?.trim() &&
      this.formData.subject?.trim());
  }

  private CreateTemplate(): void {
    this.apiService.Post<TaskTemplate>('task-templates', this.formData).subscribe({
      next: (res: any) => {
        const innerResponse = res.data;
        if (innerResponse && innerResponse.success && innerResponse.data) {
          this.templates.unshift(innerResponse.data);
          this.ApplyFilters();
          this.CloseForm();
        } else {
          alert('Error al crear la plantilla: ' + (innerResponse?.message || 'Error desconocido'));
        }
      },
      error: () => {
        alert('Error al crear la plantilla. Por favor intenta de nuevo.');
      }
    });
  }

  private UpdateTemplate(): void {
    this.apiService.Put<TaskTemplate>(`task-templates/${this.editingTemplateId}`, this.formData).subscribe({
      next: (res: any) => {
        const innerResponse = res.data;
        if (innerResponse && innerResponse.success && innerResponse.data) {
          const index = this.templates.findIndex(t => t.id === this.editingTemplateId);
          if (index !== -1) this.templates[index] = innerResponse.data;
          this.ApplyFilters();
          this.CloseForm();
        } else {
          alert('Error al actualizar la plantilla: ' + (innerResponse?.message || 'Error desconocido'));
        }
      },
      error: () => {
        alert('Error al actualizar la plantilla. Por favor intenta de nuevo.');
      }
    });
  }

  async CloseForm(): Promise<void> {
    this.showCreateForm = false;
    await new Promise(resolve => setTimeout(resolve, 0));
    this.ResetForm();
    this.cdr.detectChanges();
  }

  private ResetForm(): void {
    this.isEditing = false;
    this.editingTemplateId = null;
    this.isProcessingClick = false;
    this.formData = { name: '', authority: '', subject: '', description: '' };
  }

  OnFilterChange(): void {
    let lastDays: number | undefined;
    switch (this.selectedDays) {
      case 'Últimos 7 días': lastDays = 7; break;
      case 'Últimos 15 días': lastDays = 15; break;
      case 'Últimos 30 días': lastDays = 30; break;
      default: lastDays = undefined;
    }
    this.LoadTemplates(lastDays);
  }

  OnFilterTypeChange(): void {
    this.OnFilterChange();
  }

  get ResultCount(): number {
    return this.filteredTemplates.length;
  }



  OnTaskCreated(taskData: any): void {
    console.log('Tarea creada:', taskData);
    this.showTaskForm = false;
    this.selectedTemplateForTask = undefined;
    if (taskData) {
      alert('Tarea creada exitosamente desde plantilla');
    }
    this.cdr.detectChanges();
  }

  OnTaskFormCancel(): void {
    this.showTaskForm = false;
    this.selectedTemplateForTask = undefined;
    this.cdr.detectChanges();
  }

  OpenTaskFormFromTemplate(): void {
    if (!this.IsFormValid()) {
      alert('Por favor completa todos los campos requeridos de la plantilla primero');
      return;
    }

    if (this.isEditing && this.editingTemplateId) {
      this.apiService.Put<TaskTemplate>(`task-templates/${this.editingTemplateId}`, this.formData).subscribe({
        next: (res: any) => {
          const innerResponse = res.data;
          if (innerResponse && innerResponse.success && innerResponse.data) {
            const index = this.templates.findIndex(t => t.id === this.editingTemplateId);
            if (index !== -1) this.templates[index] = innerResponse.data;
            this.ApplyFilters();

            this.templateForTask = innerResponse.data;

            if (innerResponse.data.taskData) {
              try {
                (this.templateForTask as any).parsedTaskData = JSON.parse(innerResponse.data.taskData);
              } catch (e) {
                console.error('Error parsing taskData:', e);
              }
            }

            this.showCreateForm = false;
            this.showTaskFormModal = true;
            this.cdr.detectChanges();
          }
        },
        error: () => alert('Error al actualizar la plantilla.')
      });
    } else {
      this.apiService.Post<TaskTemplate>('task-templates', this.formData).subscribe({
        next: (res: any) => {
          const innerResponse = res.data;
          if (innerResponse && innerResponse.success && innerResponse.data) {
            this.templates.unshift(innerResponse.data);
            this.ApplyFilters();

            this.templateForTask = innerResponse.data;
            this.pendingTemplateId = innerResponse.data.id;

            this.showCreateForm = false;
            this.showTaskFormModal = true;
            this.cdr.detectChanges();
          }
        },
        error: () => alert('Error al crear la plantilla.')
      });
    }
  }

  OnTaskCreatedFromTemplate(taskData: any): void {
    this.pendingTemplateId = null;
    this.showTaskFormModal = false;
    this.templateForTask = undefined;
    if (taskData) {
      this.toastService.ShowSuccess('Plantilla creada y tarea guardada exitosamente');
      this.LoadTemplates();
    }
    this.ResetForm();
    this.cdr.detectChanges();

  }

  OnTaskFormModalCancel(): void {
    if (this.pendingTemplateId) {
      this.apiService.Delete<null>(`task-templates/${this.pendingTemplateId}`).subscribe({
        next: () => {
          this.templates = this.templates.filter(t => t.id !== this.pendingTemplateId);
          this.ApplyFilters();
          this.pendingTemplateId = null;
        },
        error: () => {
          this.pendingTemplateId = null;
        }
      });
    }

    this.showTaskFormModal = false;
    this.showCreateForm = true;
    this.templateForTask = undefined;
    this.cdr.detectChanges();
  }



}