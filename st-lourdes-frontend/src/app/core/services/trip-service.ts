import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Trip, CancellationStats } from '../models/trip.model';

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
}
