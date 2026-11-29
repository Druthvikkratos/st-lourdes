import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth-service';

@Component({
  imports: [],
  selector: 'app-employee-dashboard',
  styleUrl: './employee-dashboard.css',
  templateUrl: './employee-dashboard.html',
})
export class EmployeeDashboard {
  auth = inject(AuthService);
}
