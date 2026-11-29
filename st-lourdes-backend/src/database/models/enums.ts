export enum UserRole {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  DRIVER = 'DRIVER',
}

export enum AcType {
  AC = 'AC',
  NON_AC = 'NON_AC',
}

export enum BookingCategory {
  CORPORATE = 'CORPORATE',
  PERSONAL = 'PERSONAL',
}

export enum TripStatus {
  PENDING = 'PENDING',
  ASSIGNED = 'ASSIGNED',
  DRIVER_ARRIVED = 'DRIVER_ARRIVED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum CancellationType {
  FREE = 'FREE',
  CHARGEABLE = 'CHARGEABLE',
}
