export type AcType = 'AC' | 'NON_AC';

export interface VehicleCategory {
  id: string;
  name: string;
  seatCapacity: number;
  baseRatePerKm: number;
  waitingChargePerMin: number;
  freeWaitingMins: number;
}

export interface Vehicle {
  id: string;
  vehicleName: string;
  vehicleNo: string;
  acType: AcType;
  categoryId: string;
  category?: VehicleCategory;
  isAvailable: boolean;
}

export interface ServiceType {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}
