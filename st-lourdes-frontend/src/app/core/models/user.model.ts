// src/app/core/models/user.model.ts
export type UserRole = 'ADMIN' | 'EMPLOYEE' | 'DRIVER' | 'PUBLIC';

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  isActive: boolean;
  profilePhotoUrl?: string | null;
  employeeId?: string | null;
  companyName?: string | null;
  department?: string | null;
  officeIdPhotoUrl?: string | null;
  licenseNo?: string | null;
  licensePhotoUrl?: string | null;
  isOnDuty?: boolean;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

