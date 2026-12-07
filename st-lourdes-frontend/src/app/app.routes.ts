import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';
import { LoginComponent } from './features/auth/login-component/login-component';
import { Home } from './features/public/home/home';
import { Shell } from './shared/shell/shell';

export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: Shell,
    children: [
      {
        path: 'admin',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () => import('./features/admin-dashboard/admin-dashboard').then((m) => m.AdminDashboard),
      },
      {
        path: 'employee',
        canActivate: [roleGuard(['EMPLOYEE', 'PUBLIC'])],
        loadComponent: () => import('./features/employee-dashboard/employee-dashboard').then((m) => m.EmployeeDashboard),
      },
      {
        path: 'driver',
        canActivate: [roleGuard(['DRIVER'])],
        loadComponent: () => import('./features/driver-dashboard/driver-dashboard').then((m) => m.DriverDashboard),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
