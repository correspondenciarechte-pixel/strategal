import { ApiService } from './../../../core/services/api.service';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild, ElementRef, AfterViewInit, ChangeDetectorRef, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// Constantes para configuración
const ITEMS_PER_LOAD = 4;
const NOTIFICATIONS_LIMIT = 20;
const LOAD_DELAY = 300;
const SCROLL_THRESHOLD = 5;
const DEFAULT_NOTIFICATION_LIMIT = 5;

interface Notification {
  id: number;
  type: string;
  title: string;
  description: string;
  date: string;
  priority: 'high' | 'medium' | 'low';
}


@Component({
  selector: 'app-notification-card',
  imports: [CommonModule],
  templateUrl: './notification-card.component.html',
  styleUrls: ['./notification-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
})
export class NotificationCardComponent implements OnInit, AfterViewInit {
  @ViewChild('notificationsContainer') notificationsContainer!: ElementRef;
  private readonly router = inject(Router);

  notifications: Notification[] = [];
  displayedNotifications: Notification[] = [];
  
  private readonly itemsPerLoad = ITEMS_PER_LOAD;
  private currentNotificationsIndex = 0;
  
  isNotificationsLoading = false;
  isLoadingNotifications = false;
  showAllNotifications = false;

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.LoadNotifications();
  }

  GetUserNotifications(userId: number, limit = DEFAULT_NOTIFICATION_LIMIT): Observable<any[]> {
    return this.apiService.Get<any>('alerts/user', { userId, limit }).pipe(
      map(resp => resp.data?.data ?? [])
    );
  }

  ngAfterViewInit(): void {}


  private LoadMoreNotifications(): void {
    if (this.isNotificationsLoading || this.currentNotificationsIndex >= this.notifications.length) {
      return;
    }
    this.isNotificationsLoading = true;
    setTimeout(() => {
      const nextItems = this.notifications.slice(
        this.currentNotificationsIndex,
        this.currentNotificationsIndex + this.itemsPerLoad
      );
      this.displayedNotifications = [...this.displayedNotifications, ...nextItems];
      this.currentNotificationsIndex += this.itemsPerLoad;
      this.isNotificationsLoading = false;
    }, LOAD_DELAY);
  }

  public LoadNotifications(): void {
    this.isLoadingNotifications = true;
    const user = this.authService.currentUser();
    
    if (!user) {
      this.isLoadingNotifications = false;
      return;
    }
    
    this.GetUserNotifications(Number(user.id), NOTIFICATIONS_LIMIT).subscribe({
      next: (alerts: any[]) => {
        this.displayedNotifications = this.MapAlertsToNotifications(alerts ?? []);
        this.cdr.detectChanges();
        this.isLoadingNotifications = false;
        console.log(this.displayedNotifications);
        
      },
      error: () => {
        this.isLoadingNotifications = false;
      }
    });
  }

  private MapAlertsToNotifications(alerts: any[]): Notification[] {
    return alerts.map((alert: any) => ({
      id: alert.id,
      type: alert.caseFile?.authority?.name || 'Sin módulo',
      title: alert.task?.title || alert.caseFile?.caseNumber || 'Sin título',
      date: alert.createdAt ? this.FormatDate(alert.createdAt) : '',
      description: alert.reason || '',
      priority: 'low' as const
    }));
  }


  OnNotificationsScroll(event: Event): void {
    const element = event.target as HTMLElement;
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - SCROLL_THRESHOLD) {
      this.LoadMoreNotifications();
    }
  }


 OnDismissNotification(notificationId: number): void {
    this.apiService.Patch(`alerts/${notificationId}/handle`, {}).subscribe({
      next: () => {
        console.log(`Notificación ${notificationId} marcada como leída.`);
        this.displayedNotifications = this.displayedNotifications.filter(n => n.id !== notificationId);
        this.cdr.detectChanges();
      },
    });
  }

  GetPriorityClass(priority: string): string {
    switch (priority) {
      case 'high': return 'priority-high';
      case 'medium': return 'priority-medium';
      default: return 'priority-low';
    }
  }

  get notificationsToShow(): Notification[] {
    return this.showAllNotifications
      ? this.displayedNotifications
      : this.displayedNotifications.slice(0, DEFAULT_NOTIFICATION_LIMIT);
  }


  TrackByNotification(index: number, notification: Notification): number {
    return notification.id;
  }

  FormatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { 
      day: '2-digit', 
      month: 'short' 
    });
  }

  ViewAllNotifications(): void {
    this.router.navigate(['/notifications']);
  }
}