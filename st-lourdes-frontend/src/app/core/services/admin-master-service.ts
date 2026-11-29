import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../../environments/environment';
import { VehicleCategory, Vehicle, AcType, ServiceType } from '../models/fleet.model';
import { UserRole, User } from '../models/user.model';

@Service()
export class AdminMasterService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  getCategories() {
    return this.http.get<VehicleCategory[]>(`${this.base}/fleet/categories`);
  }

  getVehicles() {
    return this.http.get<Vehicle[]>(`${this.base}/fleet/vehicles`);
  }

  createVehicle(payload: {
    vehicleName: string;
    vehicleNo: string;
    acType: AcType;
    categoryId: string;
  }) {
    return this.http.post<Vehicle>(`${this.base}/fleet/vehicles`, payload);
  }

  toggleVehicle(id: string) {
    return this.http.patch<Vehicle>(`${this.base}/fleet/vehicles/${id}/toggle`, {});
  }

  getServices() {
    return this.http.get<ServiceType[]>(`${this.base}/fleet/services`);
  }

  createService(payload: { name: string; code: string }) {
    return this.http.post<ServiceType>(`${this.base}/fleet/services`, payload);
  }

  toggleService(id: string) {
    return this.http.patch<ServiceType>(`${this.base}/fleet/services/${id}/toggle`, {});
  }

  getUsers(role?: UserRole) {
    const query = role ? `?role=${role}` : '';
    return this.http.get<User[]>(`${this.base}/users${query}`);
  }

  createUser(payload: Partial<User> & { password: string }) {
    return this.http.post<User>(`${this.base}/users`, payload);
  }

  toggleUserActive(id: string) {
    return this.http.patch<User>(`${this.base}/users/${id}/toggle-active`, {});
  }
}
