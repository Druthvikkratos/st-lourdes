import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth-service';

@Component({
  imports: [],
  selector: 'app-driver-dashboard',
  styleUrl: './driver-dashboard.css',
  templateUrl: './driver-dashboard.html',
})
export class DriverDashboard {
  auth = inject(AuthService);
}
