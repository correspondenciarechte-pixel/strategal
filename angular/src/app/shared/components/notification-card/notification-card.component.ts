import { ApiService } from './../../../core/services/api.service';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild, ElementRef, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { AuthService } from '@app/core/services/auth.service';

interface Notification {
  id: number;
  type: string;
  title: string;
  description: string;
  date: string;
  priority: 'high' | 'medium' | 'low';
}

interface Task {
  id: number;
  type: string;
  title: string;
  category?: string;
  assignee?: string;
  assignedDate: string;
  dueDate: string;
  priority: 'high' | 'medium' | 'low';
}

interface Authority {
  name: string;
  total: number;
  pending: number;
}

interface CaseStats {
  authorities: Authority[];
  totalCases: number;
  pendingCases: number;
}

@Component({
  selector: 'app-notification-card',
  imports: [CommonModule],
  templateUrl: './notification-card.component.html',
  styleUrls: ['./notification-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
})
export class NotificationCardComponent implements OnInit, AfterViewInit {
  @ViewChild('authoritiesContainer') authoritiesContainer!: ElementRef;
  @ViewChild('tasksContainer') tasksContainer!: ElementRef;
  @ViewChild('notificationsContainer') notificationsContainer!: ElementRef;

  notifications: Notification[] = [];

  recentTasks: Task[] = [
    {
      id: 1,
      type: 'TJAAL',
      title: 'Crear borrador de demanda',
      category: 'ELITE',
      assignedDate: '2024-01-15',
      dueDate: '2024-01-20',
      priority: 'high'
    },
    {
      id: 2,
      type: 'TFJA',
      title: 'Subir documentos expediente TF-2024-045',
      category: 'BIOPAPEL',
      assignedDate: '2024-01-15',
      dueDate: '2024-01-18',
      priority: 'high'
    },
    {
      id: 3,
      type: 'CD JUDICIAL FEDERAL',
      title: 'Seguimiento caso CDT-2024-089',
      assignee: 'ANDRES PALACIOS',
      assignedDate: '2024-01-15',
      dueDate: '2024-01-22',
      priority: 'medium'
    },
    {
      id: 4,
      type: 'IMPI',
      title: 'Revisar marca registrada',
      category: 'PROPIEDAD INTELECTUAL',
      assignedDate: '2024-01-14',
      dueDate: '2024-01-25',
      priority: 'low'
    },
    {
      id: 5,
      type: 'TPA',
      title: 'Preparar audiencia',
      assignee: 'MARIA GONZALEZ',
      assignedDate: '2024-01-14',
      dueDate: '2024-01-19',
      priority: 'high'
    },
    {
      id: 6,
      type: 'ESCRITURACIONES',
      title: 'Verificar documentos notariales',
      category: 'INMOBILIARIO',
      assignedDate: '2024-01-13',
      dueDate: '2024-01-30',
      priority: 'medium'
    }
  ];

  caseStats: CaseStats = {
    authorities: [
      { name: 'TJAAL', total: 12, pending: 6 },
      { name: 'TPA', total: 8, pending: 5 },
      { name: 'IMPI', total: 4, pending: 2 },
      { name: 'CD JUDICIAL ESTATAL', total: 6, pending: 3 },
      { name: 'CONTROL DE ARRENDAMIENTOS', total: 7, pending: 4 },
      { name: 'CD JUDICIAL FEDERAL', total: 15, pending: 6 },
      { name: 'ESCRITURACIONES', total: 9, pending: 0 },
      { name: 'TRIBUNAL SUPERIOR', total: 11, pending: 3 },
      { name: 'JUZGADO CIVIL', total: 13, pending: 7 },
      { name: 'JUZGADO MERCANTIL', total: 5, pending: 1 },
      { name: 'TRIBUNAL FISCAL', total: 8, pending: 4 },
      { name: 'JUZGADO FAMILIAR', total: 10, pending: 2 },
      { name: 'TJAAL', total: 12, pending: 6 },
      { name: 'TPA', total: 8, pending: 5 },
      { name: 'IMPI', total: 4, pending: 2 },
      { name: 'CD JUDICIAL ESTATAL', total: 6, pending: 3 },
      { name: 'CONTROL DE ARRENDAMIENTOS', total: 7, pending: 4 },
      { name: 'CD JUDICIAL FEDERAL', total: 15, pending: 6 },
      { name: 'ESCRITURACIONES', total: 9, pending: 0 },
      { name: 'TRIBUNAL SUPERIOR', total: 11, pending: 3 },
      { name: 'JUZGADO CIVIL', total: 13, pending: 7 },
      { name: 'JUZGADO MERCANTIL', total: 5, pending: 1 },
      { name: 'TRIBUNAL FISCAL', total: 8, pending: 4 },
      { name: 'JUZGADO FAMILIAR', total: 10, pending: 2 },
    ],
    totalCases: 61,
    pendingCases: 38
  };

  displayedAuthorities: Authority[] = [];
  displayedTasks: Task[] = [];
  displayedNotifications: Notification[] = [];

  private readonly itemsPerLoad = 4;
  private authoritiesIndex = 0;
  private tasksIndex = 0;
  private notificationsIndex = 0;

  authoritiesLoading = false;
  tasksLoading = false;
  notificationsLoading = false;

  isLoadingNotifications = false;
  showAllNotifications = false;
  showAllTasks = false;

  constructor(
    private ApiService: ApiService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.loadNotifications();
    this.displayedTasks = [...this.recentTasks];
    this.displayedAuthorities = [...this.caseStats.authorities];
  }

  ngAfterViewInit(): void {}

  private loadDashboardData(): void {}

  private loadInitialData(): void {
    this.loadMoreAuthorities();
    this.loadMoreTasks();
    this.loadMoreNotifications();
  }

  private setupInfiniteScroll(): void {}

  private loadMoreAuthorities(): void {
    if (this.authoritiesLoading || this.authoritiesIndex >= this.caseStats.authorities.length) {
      return;
    }
    this.authoritiesLoading = true;
    setTimeout(() => {
      const nextItems = this.caseStats.authorities.slice(
        this.authoritiesIndex,
        this.authoritiesIndex + this.itemsPerLoad
      );
      this.displayedAuthorities = [...this.displayedAuthorities, ...nextItems];
      this.authoritiesIndex += this.itemsPerLoad;
      this.authoritiesLoading = false;
    }, 300);
  }

  private loadMoreTasks(): void {
    if (this.tasksLoading || this.tasksIndex >= this.recentTasks.length) {
      return;
    }
    this.tasksLoading = true;
    setTimeout(() => {
      const nextItems = this.recentTasks.slice(
        this.tasksIndex,
        this.tasksIndex + this.itemsPerLoad
      );
      this.displayedTasks = [...this.displayedTasks, ...nextItems];
      this.tasksIndex += this.itemsPerLoad;
      this.tasksLoading = false;
    }, 300);
  }

  private loadMoreNotifications(): void {
    if (this.notificationsLoading || this.notificationsIndex >= this.notifications.length) {
      return;
    }
    this.notificationsLoading = true;
    setTimeout(() => {
      const nextItems = this.notifications.slice(
        this.notificationsIndex,
        this.notificationsIndex + this.itemsPerLoad
      );
      this.displayedNotifications = [...this.displayedNotifications, ...nextItems];
      this.notificationsIndex += this.itemsPerLoad;
      this.notificationsLoading = false;
    }, 300);
  }

  loadNotifications(): void {
    this.isLoadingNotifications = true;
    const user = this.authService.currentUser();
    if (!user) {
      this.isLoadingNotifications = false;
      return;
    }
    this.ApiService.getUserNotifications(Number(user.id), 20).subscribe({
      next: (alerts) => {
        this.displayedNotifications = (alerts ?? []).map((a: any) => {
          const moduleName = a.caseFile?.module || 'Sin módulo';
          const taskTitle = a.task?.title || a.caseFile?.caseNumber || 'Sin título';
          const formattedDate = a.createdAt ? this.formatDate(a.createdAt) : '';
          return {
            id: a.id,
            type: moduleName,
            title: taskTitle,
            date: formattedDate,
            description: a.reason || '',
            priority: 'low'
          };
        });
        this.cdr.detectChanges();
        this.isLoadingNotifications = false;
      },
      error: () => {
        this.isLoadingNotifications = false;
      }
    });
  }

  onAuthoritiesScroll(event: Event): void {
    const element = event.target as HTMLElement;
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - 5) {
      this.loadMoreAuthorities();
    }
  }

  onTasksScroll(event: Event): void {
    const element = event.target as HTMLElement;
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - 5) {
      this.loadMoreTasks();
    }
  }

  onNotificationsScroll(event: Event): void {
    const element = event.target as HTMLElement;
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - 5) {
      this.loadMoreNotifications();
    }
  }

  selectAuthority(authority: Authority): void {}

  editTask(task: Task): void {}

  deleteTask(task: Task): void {
    this.recentTasks = this.recentTasks.filter(t => t.id !== task.id);
    this.displayedTasks = this.displayedTasks.filter(t => t.id !== task.id);
  }

  removeNotification(id: number): void {
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.displayedNotifications = this.displayedNotifications.filter(n => n.id !== id);
  }

  getPriorityClass(priority: string): string {
    switch (priority) {
      case 'high': return 'priority-high';
      case 'medium': return 'priority-medium';
      default: return 'priority-low';
    }
  }

  get notificationsToShow(): Notification[] {
    return this.showAllNotifications
      ? this.displayedNotifications
      : this.displayedNotifications.slice(0, 5);
  }

  get tasksToShow(): Task[] {
    return this.showAllTasks
      ? this.displayedTasks
      : this.displayedTasks.slice(0, 5);
  }

  viewAllNotifications(): void {
    this.showAllNotifications = true;
  }

  hideNotifications(): void {
    this.showAllNotifications = false;
  }

  viewAllTasks(): void {
    this.showAllTasks = true;
  }

  hideTasks(): void {
    this.showAllTasks = false;
  }

  trackByAuthority(index: number, authority: Authority): string {
    return authority.name;
  }

  trackByTask(index: number, task: Task): number {
    return task.id;
  }

  trackByNotification(index: number, notification: Notification): number {
    return notification.id;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { 
      day: '2-digit', 
      month: 'short' 
    });
  }
}