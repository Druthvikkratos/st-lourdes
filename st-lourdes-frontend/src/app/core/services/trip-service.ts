import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Trip, CancellationStats, TripStatus } from '../models/trip.model';
import { Vehicle } from '../models/fleet.model';
import { User } from '../models/user.model';

export interface AvailableResourcesResponse {
  tripId: string;
  vehicles: Vehicle[];
  drivers: User[];
}

export interface MonthlyReportResponse {
  summary: {
    totalTrips: number;
    completedTrips: number;
    pendingTrips: number;
    assignedTrips: number;
    freeCancellations: number;
    chargeableCancellations: number;
    corporateTrips: number;
    personalTrips: number;
    totalWaitingCharges: number;
  };
  trips: Trip[];
}

@Service()
export class TripService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/trips`;

  bookTrip(payload: any) {
    return this.http.post<Trip>(`${this.base}/book`, payload);
  }

  getMyBookings() {
    return this.http.get<Trip[]>(`${this.base}/my-bookings`);
  }

  getMyCancellationStats() {
    return this.http.get<CancellationStats>(`${this.base}/my-cancellation-stats`);
  }

  cancelTrip(id: string, cancellationReason: string) {
    return this.http.patch<{
      trip: Trip;
      cancellationType: 'FREE' | 'CHARGEABLE';
      policyNote: string;
    }>(`${this.base}/${id}/cancel`, { cancellationReason });
  }

  getAllTripsForAdmin(status?: TripStatus) {
    const q = status ? `?status=${status}` : '';
    return this.http.get<Trip[]>(`${this.base}/admin/all${q}`);
  }

  getAvailableResources(tripId: string) {
    return this.http.get<AvailableResourcesResponse>(
      `${this.base}/admin/${tripId}/available-resources`,
    );
  }

  assignTrip(tripId: string, vehicleId: string, driverId: string) {
    return this.http.patch<Trip>(`${this.base}/admin/${tripId}/assign`, { vehicleId, driverId });
  }

  getMonthlyReport(month?: number, year?: number) {
    const params: string[] = [];
    if (month) params.push(`month=${month}`);
    if (year) params.push(`year=${year}`);
    const q = params.length ? `?${params.join('&')}` : '';
    return this.http.get<MonthlyReportResponse>(`${this.base}/admin/monthly-report${q}`);
  }

  getDriverTrips() {
    return this.http.get<Trip[]>(`${this.base}/driver/my-trips`);
  }

  markDriverArrived(tripId: string) {
    return this.http.patch<Trip>(`${this.base}/driver/${tripId}/arrived`, {});
  }

  verifyOtpAndStart(tripId: string, otp: string) {
    return this.http.patch<Trip>(`${this.base}/driver/${tripId}/start`, { otp });
  }

  toggleDriverDuty(userId: string) {
    return this.http.patch<User>(`${environment.apiUrl}/users/${userId}/toggle-duty`, {});
  }

  // Under Employee endpoints in TripsService:
  rateTrip(tripId: string, rating: number, feedback?: string) {
    return this.http.patch<Trip>(`${this.base}/${tripId}/rate`, { rating, feedback });
  }

  // Under Driver endpoints in TripsService:
  completeTrip(
    tripId: string,
    payload?: { startOdometer?: number; endOdometer?: number; tollAndParkingCharges?: number },
  ) {
    return this.http.patch<Trip>(`${this.base}/driver/${tripId}/complete`, payload || {});
  }
}
