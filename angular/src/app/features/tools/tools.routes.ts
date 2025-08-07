// ✅ Jarabesoft Standard: Tools Routes
import { Routes } from '@angular/router';

export const TOOLS_ROUTES: Routes = [
    {
        path: '',
        redirectTo: 'api-docs',
        pathMatch: 'full'
    },
    {
        path: 'api-docs',
        loadComponent: () => import('./api-docs/api-docs.component').then(m => m.ApiDocsComponent)
    },
    {
        path: 'backups',
        loadComponent: () => import('./backups/backups.component').then(m => m.BackupsComponent)
    }
];