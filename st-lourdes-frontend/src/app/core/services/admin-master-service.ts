import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  VehicleCategory,
  Vehicle,
  AcType,
  ServiceType,
  RentalPackage,
} from '../models/fleet.model';
import { UserRole, User } from '../models/user.model';

export interface CreateUserPayload {
  role: UserRole;
  name: string;
  email: string;
  mobile: string;
  password: string;
  profilePhotoUrl?: string;
  employeeId?: string;
  companyName?: string;
  department?: string;
  officeIdPhotoUrl?: string;
  licenseNo?: string;
  licensePhotoUrl?: string;
}

@Service()
export class AdminMasterService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  getCategories() {
    return this.http.get<VehicleCategory[]>(`${this.base}/fleet/categories`);
  }

  updateCategoryTariff(id: string, payload: Partial<VehicleCategory>) {
    return this.http.patch<VehicleCategory>(`${this.base}/fleet/categories/${id}/tariff`, payload);
  }

  getRentalPackages() {
    return this.http.get<RentalPackage[]>(`${this.base}/fleet/rental-packages`);
  }

  createRentalPackage(payload: Partial<RentalPackage>) {
    return this.http.post<RentalPackage>(`${this.base}/fleet/rental-packages`, payload);
  }

  deleteRentalPackage(id: string) {
    return this.http.delete(`${this.base}/fleet/rental-packages/${id}`);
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

  uploadDocument(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string }>(`${this.base}/users/upload-doc`, formData);
  }

  toggleUserActive(id: string) {
    return this.http.patch<User>(`${this.base}/users/${id}/toggle-active`, {});
  }
}
