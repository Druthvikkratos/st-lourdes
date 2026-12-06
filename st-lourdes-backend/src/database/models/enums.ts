export enum UserRole {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  DRIVER = 'DRIVER',
  PUBLIC = 'PUBLIC',
}

export enum AcType {
  AC = 'AC',
  NON_AC = 'NON_AC',
}

export enum BookingCategory {
  CORPORATE = 'CORPORATE',
  PERSONAL = 'PERSONAL',
}

export enum OutstationTripType {
  ONE_WAY = 'ONE_WAY',
  ROUND_TRIP = 'ROUND_TRIP',
}

export enum DailyShiftType {
  PICKUP_ONLY = 'PICKUP_ONLY',
  DROP_ONLY = 'DROP_ONLY',
  BOTH_WAYS = 'BOTH_WAYS',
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
