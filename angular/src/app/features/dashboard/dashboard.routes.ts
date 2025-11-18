// ✅ Jarabesoft Standard: Dashboard Routes
import { Routes } from '@angular/router';

export const DASHBOARD_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./dashboard.component').then(m => m.DashboardComponent)
    },
    {
        path: 'overview',
        loadComponent: () => import('./overview/overview.component').then(m => m.OverviewComponent)
    },
    {
        path: 'task-template',
        loadComponent: () => import('../task/task-template-page/task-template-page.component').then(m => m.TaskTemplatePageComponent)
    },
    {
        path: 'Notifications',
        loadComponent: () => import('../../shared/components/notification-rule-form/notification-rule-form.component').then(m => m.NotificationRuleFormComponent)
    },
];