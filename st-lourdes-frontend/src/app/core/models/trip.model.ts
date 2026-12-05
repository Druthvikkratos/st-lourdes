import { AcType, RentalPackage, ServiceType, Vehicle, VehicleCategory } from './fleet.model';
import { User } from './user.model';

export type BookingCategory = 'CORPORATE' | 'PERSONAL';
export type OutstationTripType = 'ONE_WAY' | 'ROUND_TRIP';
export type DailyShiftType = 'PICKUP_ONLY' | 'DROP_ONLY' | 'BOTH_WAYS';

export type TripStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'DRIVER_ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';
export type CancellationType = 'FREE' | 'CHARGEABLE';

export interface Trip {
  id: string;
  tripCode: string;
  employeeId: string;
  employee?: Partial<User>;
  bookingCategory: BookingCategory;
  serviceTypeId: string;
  serviceType?: ServiceType;
  requestedCategoryId: string;
  requestedCategory?: VehicleCategory;
  requestedAcType: AcType;
  passengerCount: number;
  journeyDate: string;
  pickupTime: string;
  estimatedEndTime: string;
  pickupAddress: string;
  pickupLat?: number | null;
  pickupLng?: number | null;
  dropAddress: string;
  dropLat?: number | null;
  dropLng?: number | null;
  remarks?: string | null;
  rentalPackageId?: string | null;
  rentalPackage?: RentalPackage | null;
  flightNumber?: string | null;
  outstationType?: OutstationTripType | null;
  returnDate?: string | null;
  subscriptionGroupId?: string | null;
  dailyShiftType?: DailyShiftType | null;
  estimatedDistanceKm: number;
  estimatedFare: number;
  airportTollCharge: number;
  driverBataTotal: number;
  startOdometer?: number | null;
  endOdometer?: number | null;
  actualDistanceKm: number;
  tollAndParkingCharges: number;
  gstAmount: number;
  finalTotalAmount: number;
  vehicleId?: string | null;
  vehicle?: Vehicle | null;
  driverId?: string | null;
  driver?: Partial<User> | null;
  startOtp?: string | null;
  status: TripStatus;
  driverArrivedAt?: string | null;
  tripStartedAt?: string | null;
  tripCompletedAt?: string | null;
  waitingMinutes: number;
  waitingCharges: number;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  cancellationType?: CancellationType | null;
  rating?: number | null;
  feedback?: string | null;
  createdAt: string;
}

export interface CancellationStats {
  monthlyFreeLimit: number;
  freeUsed: number;
  freeRemaining: number;
  chargeableCount: number;
  totalCancelledThisMonth: number;
}