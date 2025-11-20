import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';
import { ApiService } from '@app/core/services/api.service';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';



@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, BreadcrumbComponent, PageContainerComponent],
  templateUrl: './notifications-page.component.html',
  styleUrls: ['./notifications-page.component.scss']
})
export class NotificationsPageComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly apiService = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected notifications: any[] = [];
  
  protected pageTitle = 'Notificaciones';
  protected pageSubtitle = 'Gestiona todas tus notificaciones';


  ngOnInit(): void {
    this.LoadNotifications();
  }

  private LoadNotifications(): void {
    const currentUser = this.authService.GetCurrentUser();
    
    if (!currentUser?.id) {
      this.toastService.ShowError('Usuario no encontrado');
      return;
    }
    
    this.apiService.Get<any>(`alerts/user?userId=${currentUser.id}&limit=20`).subscribe({
      next: (response) => {
        if (response.success && response.data ) {
          
          if (response.data.data && Array.isArray(response.data.data)) {
            this.notifications = response.data.data;
          } else {
            this.notifications = [];
          }
          
          this.cdr.detectChanges();
        } 
      },
      error: (error) => {
        console.error('Error cargando notificaciones:', error);
        this.toastService.ShowError('Error al cargar las notificaciones');
        this.cdr.detectChanges();
      }
    });
  }

  protected trackByNotificationId(index: number, notification: any): number {
    return notification.id || index;
  }

  protected GetPriorityClass(priority: any): string {
    if (!priority?.name) {
      return 'priority-baja';
    }
    
    const priorityName = priority.name.toLowerCase();
    switch (priorityName) {
      case 'alta':
        return 'priority-alta';
      case 'media':
        return 'priority-media';
      case 'baja':
        return 'priority-baja';
      default:
        return 'priority-baja';
    }
  }

}
