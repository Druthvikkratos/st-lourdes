export type AcType = 'AC' | 'NON_AC';

export interface VehicleCategory {
  id: string;
  name: string;
  seatCapacity: number;
  baseIncludedKm: number;
  acBaseFare: number;
  acRatePerKm: number;
  nonAcBaseFare: number;
  nonAcRatePerKm: number;
  outstationMinKmPerDay: number;
  driverBataPerDay: number;
  airportTollFee: number;
  nightAllowance: number;
  waitingChargePerMin: number;
  freeWaitingMins: number;
}

export interface RentalPackage {
  id: string;
  name: string;
  includedHours: number;
  includedKm: number;
  categoryId: string;
  category?: VehicleCategory;
  acPackagePrice: number;
  nonAcPackagePrice: number;
  extraHourRate: number;
  extraKmRate: number;
  isActive: boolean;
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