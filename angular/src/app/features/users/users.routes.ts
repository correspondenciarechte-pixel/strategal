// ✅ Jarabesoft Standard: Users Routes
import { Routes } from '@angular/router';

export const USERS_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./users-list/users-list.component').then(m => m.UsersListComponent)
    },
    {
        path: 'create',
        loadComponent: () => import('./users-create/users-create.component').then(m => m.UsersCreateComponent)
    },
    {
        path: 'roles',
        loadComponent: () => import('./roles/roles.component').then(m => m.RolesComponent)
    }
];