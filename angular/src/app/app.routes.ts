import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
    {
        path: '',
        redirectTo: '/dashboard',
        pathMatch: 'full'
    },
    {
        path: 'case-client/:clientId',
        canActivate: [authGuard],
        loadComponent: () => import('./features/client-cases-page/client-cases-page.component').then(m => m.ClientCasesPageComponent)
    },
    {
        path: 'auth',
        canActivate: [guestGuard],
        loadChildren: () => import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES)
    },
    {
        path: 'dashboard',
        canActivate: [authGuard],
        loadChildren: () => import('./features/dashboard/dashboard.routes').then(m => m.DASHBOARD_ROUTES)
    },
    {
        path: 'clients',
        canActivate: [authGuard],
        loadComponent: () => import('./features/clients-page/clients-page.component').then(m => m.ClientsPageComponent)
    },
    {
        path: 'users',
        canActivate: [authGuard],
        loadChildren: () => import('./features/users/users.routes').then(m => m.USERS_ROUTES)
    },
    {
        path: 'reports',
        canActivate: [authGuard],
        loadChildren: () => import('./features/reports/reports.routes').then(m => m.REPORTS_ROUTES)
    },
    {
        path: 'settings',
        canActivate: [authGuard],
        loadChildren: () => import('./features/settings/settings.routes').then(m => m.SETTINGS_ROUTES)
    },
    {
        path: 'tools',
        canActivate: [authGuard],
        loadChildren: () => import('./features/tools/tools.routes').then(m => m.TOOLS_ROUTES)
    },
    {
        path: 'task-detail/:id',
        loadComponent: () => import('./features/task/task-detail/task-detail.component').then(m => m.TaskDetailComponent)
    },
    {
        path: 'privacy-policy',
        loadComponent: () => import('./features/privacy-policy/privacy-policy.component').then(m => m.PrivacyPolicyComponent)
    },
    {
        path: 'tasks',
        loadComponent: () => import('./features/task/task-page/task-page.component').then(m => m.TaskPageComponent)
    },
    {
        path: 'notifications',
        canActivate: [authGuard],
        loadComponent: () => import('./features/notifications/notifications-page.component').then(m => m.NotificationsPageComponent)
    },
    {
        path: 'subject/:subjectId',
        canActivate: [authGuard],
        loadComponent: () => import('./features/subject-page/subject-page.component').then(m => m.SubjectPageComponent)
    },
    {
        path: 'subject/:subjectId/authority/:authorityId/cases',
        canActivate: [authGuard],
        loadComponent: () => import('./shared/components/case-file-information-table/case-file-information-table').then(m => m.CaseFileInformationTableComponent)
    },
    {
        path: 'subject/:subjectId/authority/:authorityId/tracking',
        canActivate: [authGuard],
        loadComponent: () => import('./shared/components/tracking-board/tracking-board.component').then(m => m.TrackingBoardComponent)
    },
    {
        path: 'sub-workflow',
        canActivate: [authGuard],
        loadComponent: () => import('./features/sub-workflow-page/sub-workflow-page.component').then(m => m.SubWorkflowPageComponent)
    },
    {
        path: 'case-file/:id',
        canActivate: [authGuard],
        loadComponent: () => import('./features/case-file-detail/case-file-detail.component').then(m => m.CaseFileDetailComponent)
    },
    {
        path: 'expedientes',
        canActivate: [authGuard],
        loadComponent: () => import('./features/boletines-page/boletines-page.component').then(m => m.BoletinesPageComponent)
    },
    {
        path: 'tracking-board-page',
        loadComponent: () => import('./features/tracking-board-page/tracking-board-page.component').then(m => m.TrackingBoardPageComponent)
    },
    { 
        path: 'configuraciones',
        data: { breadcrumb: 'Configuraciones' }, 
        children: [
            {
                path: 'salas',
                loadComponent: () => import('./shared/components/room/room.component').then(m => m.RoomComponent),
                data: { breadcrumb: 'Salas' } 
            }
        ]
    },
    {
        path: 'scheduled-notifications',
        canActivate: [authGuard],
        loadComponent: () => import('./features/notifications/notification-rules-page.component').then(m => m.NotificationRulesPageComponent)
    },
    {
        path: '**',
        loadComponent: () => import('./features/not-found/not-found.component').then(m => m.NotFoundComponent)
    },


]; 