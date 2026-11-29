import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth-service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminMasterService } from '../../core/services/admin-master-service';
import { VehicleCategory, Vehicle, ServiceType } from '../../core/models/fleet.model';
import { User } from '../../core/models/user.model';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-admin-dashboard',
  styleUrl: './admin-dashboard.css',
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard {
  auth = inject(AuthService);
  private api = inject(AdminMasterService);
  private fb = inject(FormBuilder);

  activeTab = signal<'FLEET' | 'USERS' | 'SERVICES'>('FLEET');
  categories = signal<VehicleCategory[]>([]);
  vehicles = signal<Vehicle[]>([]);
  users = signal<User[]>([]);
  services = signal<ServiceType[]>([]);
  toastMsg = signal('');
  errorMsg = signal('');

  driverCount = computed(() => this.users().filter((u) => u.role === 'DRIVER').length);
  employeeCount = computed(() => this.users().filter((u) => u.role === 'EMPLOYEE').length);

  vehicleForm = this.fb.nonNullable.group({
    vehicleName: ['', Validators.required],
    vehicleNo: ['', Validators.required],
    categoryId: ['', Validators.required],
    acType: ['AC' as 'AC' | 'NON_AC', Validators.required],
  });

  userForm = this.fb.nonNullable.group({
    role: ['EMPLOYEE' as 'ADMIN' | 'EMPLOYEE' | 'DRIVER', Validators.required],
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', Validators.required],
    password: ['Password@123', [Validators.required, Validators.minLength(6)]],
    employeeId: [''],
    department: [''],
    licenseNo: [''],
  });

  serviceForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    code: ['', Validators.required],
  });

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    this.api.getCategories().subscribe((res) => this.categories.set(res));
    this.api.getVehicles().subscribe((res) => this.vehicles.set(res));
    this.api.getUsers().subscribe((res) => this.users.set(res));
    this.api.getServices().subscribe((res) => this.services.set(res));
  }

  addVehicle() {
    if (this.vehicleForm.invalid) return;
    this.api.createVehicle(this.vehicleForm.getRawValue()).subscribe({
      next: (v) => {
        this.vehicles.update((list) => [v, ...list]);
        this.vehicleForm.reset({ vehicleName: '', vehicleNo: '', categoryId: '', acType: 'AC' });
        this.toastMsg.set('Vehicle added to fleet successfully.');
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to add vehicle'),
    });
  }

  toggleVehicle(id: string) {
    this.api.toggleVehicle(id).subscribe((updated) => {
      this.vehicles.update((list) => list.map((v) => (v.id === id ? updated : v)));
    });
  }

  addUser() {
    if (this.userForm.invalid) return;
    this.api.createUser(this.userForm.getRawValue()).subscribe({
      next: (u) => {
        this.users.update((list) => [u, ...list]);
        this.userForm.reset({
          role: 'EMPLOYEE',
          name: '',
          email: '',
          mobile: '',
          password: 'Password@123',
          employeeId: '',
          department: '',
          licenseNo: '',
        });
        this.toastMsg.set('Account created successfully.');
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to create user'),
    });
  }

  toggleUser(id: string) {
    this.api.toggleUserActive(id).subscribe((updated) => {
      this.users.update((list) => list.map((u) => (u.id === id ? updated : u)));
    });
  }

  addService() {
    if (this.serviceForm.invalid) return;
    this.api.createService(this.serviceForm.getRawValue()).subscribe({
      next: (s) => {
        this.services.update((list) => [...list, s]);
        this.serviceForm.reset();
        this.toastMsg.set('Travel service added.');
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to add service'),
    });
  }

  toggleService(id: string) {
    this.api.toggleService(id).subscribe((updated) => {
      this.services.update((list) => list.map((s) => (s.id === id ? updated : s)));
    });
  }
}
