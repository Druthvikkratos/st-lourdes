import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';
import { LoginComponent } from './features/auth/login-component/login-component';
import { AdminDashboard } from './features/admin-dashboard/admin-dashboard';
import { EmployeeDashboard } from './features/employee-dashboard/employee-dashboard';
import { DriverDashboard } from './features/driver-dashboard/driver-dashboard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'admin',
    component: AdminDashboard,
    canActivate: [roleGuard(['ADMIN'])],
  },
  {
    path: 'employee',
    component: EmployeeDashboard,
    canActivate: [roleGuard(['EMPLOYEE'])],
  },
  {
    path: 'driver',
    component: DriverDashboard,
    canActivate: [roleGuard(['DRIVER'])],
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
