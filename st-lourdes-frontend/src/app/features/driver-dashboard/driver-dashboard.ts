import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth-service';
import { Trip } from '../../core/models/trip.model';
import { TripService } from '../../core/services/trip-service';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  imports: [DatePipe],
  selector: 'app-driver-dashboard',
  styleUrl: './driver-dashboard.css',
  templateUrl: './driver-dashboard.html',
})
export class DriverDashboard {
  auth = inject(AuthService);
  private tripsApi = inject(TripService);
  private route = inject(ActivatedRoute);

  activeTab = signal<'ACTIVE' | 'COMPLETED'>('ACTIVE');
  trips = signal<Trip[]>([]);
  otpInputs = signal<Record<string, string>>({});
  closeInputs = signal<
    Record<string, { startOdometer?: number; endOdometer?: number; tollAndParkingCharges?: number }>
  >({});
  busyTripId = signal<string | null>(null);
  toastMsg = signal('');
  errorMsg = signal('');

  isOnDuty = computed(() => Boolean(this.auth.currentUser()?.isOnDuty));
  activeRides = computed(() =>
    this.trips().filter((t) => ['ASSIGNED', 'DRIVER_ARRIVED', 'IN_PROGRESS'].includes(t.status)),
  );
  completedRides = computed(() => this.trips().filter((t) => t.status === 'COMPLETED'));

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((p) => {
      const t = p.get('tab');
      if (t === 'ACTIVE' || t === 'COMPLETED') this.activeTab.set(t);
    });
  }

  ngOnInit() {
    this.loadMyTrips();
  }

  loadMyTrips() {
    this.tripsApi.getDriverTrips().subscribe({
      next: (res) => this.trips.set(res),
      error: (err) => this.errorMsg.set(err?.error?.message || 'Unable to load assigned trips'),
    });
  }

  toggleDuty() {
    const user = this.auth.currentUser();
    if (!user) return;
    this.tripsApi.toggleDriverDuty(user.id).subscribe({
      next: (updatedUser) => {
        const merged = { ...user, isOnDuty: updatedUser.isOnDuty };
        this.auth.currentUser.set(merged);
        this.toastMsg.set(
          `Duty status updated to ${updatedUser.isOnDuty ? 'ON DUTY' : 'OFF DUTY'}.`,
        );
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to update duty status'),
    });
  }

  getGoogleMapsUrl(address: string, lat?: number | null, lng?: number | null): string {
    const destination = lat && lng ? `${lat},${lng}` : encodeURIComponent(address);
    return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
  }

  updateOtpInput(tripId: string, val: string) {
    const clean = val.replace(/\D/g, '').slice(0, 4);
    this.otpInputs.update((map) => ({ ...map, [tripId]: clean }));
  }

  updateCloseField(
    tripId: string,
    field: 'startOdometer' | 'endOdometer' | 'tollAndParkingCharges',
    val: string,
  ) {
    const num = val === '' ? undefined : Number(val);
    this.closeInputs.update((map) => ({
      ...map,
      [tripId]: { ...(map[tripId] || {}), [field]: num },
    }));
  }

  onMarkArrived(tripId: string) {
    this.busyTripId.set(tripId);
    this.errorMsg.set('');
    this.tripsApi.markDriverArrived(tripId).subscribe({
      next: (updated) => {
        this.busyTripId.set(null);
        this.trips.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
        this.toastMsg.set(`Arrival logged for ${updated.tripCode}. Waiting timer started.`);
      },
      error: (err) => {
        this.busyTripId.set(null);
        this.errorMsg.set(err?.error?.message || 'Failed to mark arrival');
      },
    });
  }

  onVerifyOtpAndStart(tripId: string) {
    const otp = this.otpInputs()[tripId] || '';
    if (otp.length !== 4) return;

    this.busyTripId.set(tripId);
    this.errorMsg.set('');
    this.tripsApi.verifyOtpAndStart(tripId, otp).subscribe({
      next: (updated) => {
        this.busyTripId.set(null);
        this.trips.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
        this.toastMsg.set(
          `OTP verified! Trip ${updated.tripCode} started. Waiting time: ${updated.waitingMinutes} mins (₹${updated.waitingCharges}).`,
        );
      },
      error: (err) => {
        this.busyTripId.set(null);
        this.errorMsg.set(err?.error?.message || 'Invalid OTP');
      },
    });
  }

  onCompleteTrip(tripId: string) {
    this.busyTripId.set(tripId);
    this.errorMsg.set('');
    const payload = this.closeInputs()[tripId];

    this.tripsApi.completeTrip(tripId, payload).subscribe({
      next: (updated) => {
        this.busyTripId.set(null);
        this.trips.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
        this.toastMsg.set(
          `Trip ${updated.tripCode} completed! Final GST Invoice Total: ₹${updated.finalTotalAmount}`,
        );
      },
      error: (err) => {
        this.busyTripId.set(null);
        this.errorMsg.set(err?.error?.message || 'Failed to complete trip');
      },
    });
  }
}
