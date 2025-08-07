// ✅ Jarabesoft Standard: Reports Routes
import { Routes } from '@angular/router';

export const REPORTS_ROUTES: Routes = [
    {
        path: '',
        redirectTo: 'analytics',
        pathMatch: 'full'
    },
    {
        path: 'analytics',
        loadComponent: () => import('./analytics/analytics.component').then(m => m.AnalyticsComponent)
    },
    {
        path: 'logs',
        loadComponent: () => import('./logs/logs.component').then(m => m.LogsComponent)
    },
    {
        path: 'audit',
        loadComponent: () => import('./audit/audit.component').then(m => m.AuditComponent)
    }
];