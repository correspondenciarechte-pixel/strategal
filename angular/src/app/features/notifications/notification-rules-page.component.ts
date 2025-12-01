import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';
import { NotificationRuleFormComponent } from '@app/shared/components/notification-rule-form/notification-rule-form.component';

@Component({
  selector: 'app-notification-rules-page',
  standalone: true,
  imports: [
    CommonModule,
    PageHeaderComponent,
    BreadcrumbComponent,
    PageContainerComponent,
    NotificationRuleFormComponent
  ],
  templateUrl: './notification-rules-page.component.html',
  styleUrls: ['./notification-rules-page.component.scss']
})
export class NotificationRulesPageComponent {
  protected pageTitle = 'Avisos Automáticos';
  protected pageSubtitle = 'Gestiona las reglas de notificaciones automáticas del sistema';
}


