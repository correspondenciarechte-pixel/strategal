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
        path: 'create-casefile',
        loadComponent: () => import('../create-casefile/create-casefile.component').then(m => m.CreateCasefileComponent)
    }

];