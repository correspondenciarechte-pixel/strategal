// ✅ Jarabesoft Standard: Settings Routes
import { Routes } from '@angular/router';

export const SETTINGS_ROUTES: Routes = [
    {
        path: '',
        redirectTo: 'profile',
        pathMatch: 'full'
    },
    {
        path: 'profile',
        loadComponent: () => import('./profile/profile.component').then(m => m.ProfileComponent)
    },
    {
        path: 'system',
        loadComponent: () => import('./system/system.component').then(m => m.SystemComponent)
    },
    {
        path: 'security',
        loadComponent: () => import('./security/security.component').then(m => m.SecurityComponent)
    }
];