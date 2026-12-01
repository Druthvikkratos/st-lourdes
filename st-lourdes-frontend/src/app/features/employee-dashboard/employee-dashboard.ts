import { Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { AuthService } from '../../core/services/auth-service';
import * as L from 'leaflet';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminMasterService } from '../../core/services/admin-master-service';
import { LocationService, LocationSuggestion } from '../../core/services/location-service';
import { TripService } from '../../core/services/trip-service';
import { ServiceType, VehicleCategory } from '../../core/models/fleet.model';
import { CancellationStats, Trip } from '../../core/models/trip.model';

@Component({
  imports: [ReactiveFormsModule, DatePipe],
  selector: 'app-employee-dashboard',
  styleUrl: './employee-dashboard.css',
  templateUrl: './employee-dashboard.html',
})
export class EmployeeDashboard {
  auth = inject(AuthService);
  private masterApi = inject(AdminMasterService);
  private tripsApi = inject(TripService);
  private locationApi = inject(LocationService);
  private fb = inject(FormBuilder);

  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;
  private map?: L.Map;
  private pickupMarker?: L.CircleMarker;
  private dropMarker?: L.CircleMarker;

  activeTab = signal<'BOOK' | 'MY_TRIPS' | 'CANCELLATIONS'>('BOOK');
  services = signal<ServiceType[]>([]);
  categories = signal<VehicleCategory[]>([]);
  myTrips = signal<Trip[]>([]);
  cancelStats = signal<CancellationStats | null>(null);

  pickupSuggestions = signal<LocationSuggestion[]>([]);
  dropSuggestions = signal<LocationSuggestion[]>([]);
  pickupCoords = signal<{ lat: number; lng: number } | null>(null);
  dropCoords = signal<{ lat: number; lng: number } | null>(null);
  mapClickTarget = signal<'PICKUP' | 'DROP'>('PICKUP');

  tripToCancel = signal<Trip | null>(null);
  cancelReason = signal('');
  submitting = signal(false);
  toastMsg = signal('');
  errorMsg = signal('');

  todayStr = new Date().toISOString().split('T')[0];

  activeServices = computed(() => this.services().filter((s) => s.isActive));
  activeTrips = computed(() => this.myTrips().filter((t) => t.status !== 'CANCELLED'));
  cancellableTrips = computed(() =>
    this.myTrips().filter((t) => t.status === 'PENDING' || t.status === 'ASSIGNED'),
  );
  cancelledTrips = computed(() => this.myTrips().filter((t) => t.status === 'CANCELLED'));

  eligibleCategories = computed(() => {
    const pax = Number(this.bookingForm.controls.passengerCount.value || 1);
    return this.categories().filter((c) => c.seatCapacity >= pax);
  });

  bookingForm = this.fb.nonNullable.group({
    bookingCategory: ['CORPORATE' as 'CORPORATE' | 'PERSONAL', Validators.required],
    serviceTypeId: ['', Validators.required],
    passengerCount: [1, [Validators.required, Validators.min(1), Validators.max(49)]],
    requestedAcType: ['AC' as 'AC' | 'NON_AC', Validators.required],
    requestedCategoryId: ['', Validators.required],
    journeyDate: [this.todayStr, Validators.required],
    pickupTimeOnly: ['09:30', Validators.required],
    pickupAddress: ['', Validators.required],
    dropAddress: ['', Validators.required],
    remarks: [''],
  });

  ngOnInit() {
    this.masterApi.getServices().subscribe((res) => this.services.set(res));
    this.masterApi.getCategories().subscribe((res) => this.categories.set(res));
    this.refreshTripsAndStats();
  }

  ngAfterViewInit() {
    this.initMap();
  }

  ngOnDestroy() {
    this.map?.remove();
  }

  switchTab(tab: 'BOOK' | 'MY_TRIPS' | 'CANCELLATIONS') {
    this.activeTab.set(tab);
    if (tab === 'BOOK') {
      setTimeout(() => this.initMap(), 50);
    }
  }

  private initMap() {
    if (!this.mapContainer?.nativeElement) return;
    this.map?.remove();
    // Default centered on Chennai
    this.map = L.map(this.mapContainer.nativeElement).setView([13.0827, 80.2707], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      const target = this.mapClickTarget();
      this.locationApi.reverseGeocode(lat, lng).subscribe((address) => {
        this.selectSuggestion(target, { label: address, lat, lng });
      });
    });
  }

  refreshTripsAndStats() {
    this.tripsApi.getMyBookings().subscribe((res) => this.myTrips.set(res));
    this.tripsApi.getMyCancellationStats().subscribe((res) => this.cancelStats.set(res));
  }

  onPassengerChange() {
    const currentCatId = this.bookingForm.controls.requestedCategoryId.value;
    if (currentCatId && !this.eligibleCategories().some((c) => c.id === currentCatId)) {
      this.bookingForm.controls.requestedCategoryId.setValue('');
    }
  }

  onSearchLocation(type: 'PICKUP' | 'DROP', text: string) {
    this.locationApi.searchPlaces(text).subscribe((list) => {
      if (type === 'PICKUP') this.pickupSuggestions.set(list);
      else this.dropSuggestions.set(list);
    });
  }

  selectSuggestion(type: 'PICKUP' | 'DROP', sug: LocationSuggestion) {
    if (type === 'PICKUP') {
      this.bookingForm.controls.pickupAddress.setValue(sug.label);
      this.pickupCoords.set({ lat: sug.lat, lng: sug.lng });
      this.pickupSuggestions.set([]);
      if (this.map && sug.lat && sug.lng) {
        this.pickupMarker?.remove();
        this.pickupMarker = L.circleMarker([sug.lat, sug.lng], { color: '#15803d', radius: 8 })
          .addTo(this.map)
          .bindPopup('Pickup: ' + sug.label)
          .openPopup();
        this.map.setView([sug.lat, sug.lng], 14);
      }
      this.mapClickTarget.set('DROP');
    } else {
      this.bookingForm.controls.dropAddress.setValue(sug.label);
      this.dropCoords.set({ lat: sug.lat, lng: sug.lng });
      this.dropSuggestions.set([]);
      if (this.map && sug.lat && sug.lng) {
        this.dropMarker?.remove();
        this.dropMarker = L.circleMarker([sug.lat, sug.lng], { color: '#dc2626', radius: 8 })
          .addTo(this.map)
          .bindPopup('Drop: ' + sug.label)
          .openPopup();
        this.map.setView([sug.lat, sug.lng], 14);
      }
    }
  }

  submitBooking() {
    if (this.bookingForm.invalid) return;
    this.submitting.set(true);
    this.errorMsg.set('');

    const raw = this.bookingForm.getRawValue();
    const pickupIso = new Date(`${raw.journeyDate}T${raw.pickupTimeOnly}:00`).toISOString();

    this.tripsApi
      .bookTrip({
        bookingCategory: raw.bookingCategory,
        serviceTypeId: raw.serviceTypeId,
        requestedCategoryId: raw.requestedCategoryId,
        requestedAcType: raw.requestedAcType,
        passengerCount: Number(raw.passengerCount),
        journeyDate: raw.journeyDate,
        pickupTime: pickupIso,
        pickupAddress: raw.pickupAddress,
        pickupLat: this.pickupCoords()?.lat,
        pickupLng: this.pickupCoords()?.lng,
        dropAddress: raw.dropAddress,
        dropLat: this.dropCoords()?.lat,
        dropLng: this.dropCoords()?.lng,
        remarks: raw.remarks,
      })
      .subscribe({
        next: (trip) => {
          this.submitting.set(false);
          this.toastMsg.set(`Trip ${trip.tripCode} booked successfully! Awaiting Admin dispatch.`);
          this.bookingForm.patchValue({ pickupAddress: '', dropAddress: '', remarks: '' });
          this.refreshTripsAndStats();
          this.activeTab.set('MY_TRIPS');
        },
        error: (err) => {
          this.submitting.set(false);
          this.errorMsg.set(err?.error?.message || 'Booking failed');
        },
      });
  }

  isFreeCancellationEligible(pickupTimeIso: string): boolean {
    const msLeft = new Date(pickupTimeIso).getTime() - Date.now();
    const hasQuota = (this.cancelStats()?.freeRemaining ?? 0) > 0;
    return msLeft >= 60 * 60 * 1000 && hasQuota;
  }

  openCancelBox(trip: Trip) {
    this.tripToCancel.set(trip);
    this.cancelReason.set('');
  }

  confirmCancel() {
    const target = this.tripToCancel();
    if (!target || !this.cancelReason().trim()) return;

    this.tripsApi.cancelTrip(target.id, this.cancelReason()).subscribe({
      next: (res) => {
        this.toastMsg.set(
          `${target.tripCode} cancelled (${res.cancellationType}). ${res.policyNote}`,
        );
        this.tripToCancel.set(null);
        this.cancelReason.set('');
        this.refreshTripsAndStats();
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Cancellation failed'),
    });
  }
}
