export type UserRole = 'ADMIN' | 'EMPLOYEE' | 'DRIVER';

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  isActive: boolean;
  employeeId?: string | null;
  department?: string | null;
  licenseNo?: string | null;
  isOnDuty?: boolean;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}