import { Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { AuthService } from '../../core/services/auth-service';
import * as L from 'leaflet';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminMasterService } from '../../core/services/admin-master-service';
import { LocationService, LocationSuggestion } from '../../core/services/location-service';
import { TripService } from '../../core/services/trip-service';
import { RentalPackage, ServiceType, VehicleCategory } from '../../core/models/fleet.model';
import {
  CancellationStats,
  DailyShiftType,
  OutstationTripType,
  Trip,
} from '../../core/models/trip.model';
import { Subscription } from 'rxjs';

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
  private formSub?: Subscription;

  activeTab = signal<'BOOK' | 'MY_TRIPS' | 'CANCELLATIONS'>('BOOK');
  services = signal<ServiceType[]>([]);
  categories = signal<VehicleCategory[]>([]);
  rentalPackages = signal<RentalPackage[]>([]);
  myTrips = signal<Trip[]>([]);
  cancelStats = signal<CancellationStats | null>(null);
  formTick = signal(0);

  pickupSuggestions = signal<LocationSuggestion[]>([]);
  dropSuggestions = signal<LocationSuggestion[]>([]);
  pickupCoords = signal<{ lat: number; lng: number } | null>(null);
  dropCoords = signal<{ lat: number; lng: number } | null>(null);
  routeMetrics = signal<{ distanceKm: number; durationMins: number } | null>(null);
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

  bookingForm = this.fb.nonNullable.group({
    bookingCategory: ['CORPORATE' as 'CORPORATE' | 'PERSONAL', Validators.required],
    serviceTypeId: ['', Validators.required],
    passengerCount: [1, [Validators.required, Validators.min(1), Validators.max(49)]],
    requestedAcType: ['AC' as 'AC' | 'NON_AC', Validators.required],
    requestedCategoryId: ['', Validators.required],
    rentalPackageId: [''],
    flightNumber: [''],
    outstationType: ['ROUND_TRIP' as OutstationTripType],
    returnDate: [this.todayStr],
    subscriptionEndDate: [this.todayStr],
    dailyShiftType: ['BOTH_WAYS' as DailyShiftType],
    returnPickupTimeOnly: ['18:30'],
    skipWeekends: [true],
    journeyDate: [this.todayStr, Validators.required],
    pickupTimeOnly: ['09:30', Validators.required],
    pickupAddress: ['', Validators.required],
    dropAddress: ['', Validators.required],
    remarks: [''],
  });

  selectedServiceCode = computed(() => {
    this.formTick();
    const id = this.bookingForm.controls.serviceTypeId.value;
    return this.services().find((s) => s.id === id)?.code || '';
  });

  eligibleCategories = computed(() => {
    this.formTick();
    const pax = Number(this.bookingForm.controls.passengerCount.value || 1);
    return this.categories().filter((c) => c.seatCapacity >= pax);
  });

  eligibleRentalPackages = computed(() => {
    this.formTick();
    const catId = this.bookingForm.controls.requestedCategoryId.value;
    return this.rentalPackages().filter((p) => !catId || p.categoryId === catId);
  });

  fareEstimate = computed(() => {
    this.formTick();
    const catId = this.bookingForm.controls.requestedCategoryId.value;
    const cat = this.categories().find((c) => c.id === catId);
    if (!cat) return null;

    const code = this.selectedServiceCode();
    const isAc = this.bookingForm.controls.requestedAcType.value === 'AC';
    const dist = this.routeMetrics()?.distanceKm || 12;

    if (code === 'INTRACITY_ROUND') {
      const pkgId = this.bookingForm.controls.rentalPackageId.value;
      const pkg = this.rentalPackages().find((p) => p.id === pkgId);
      if (!pkg) return null;
      const base = isAc ? pkg.acPackagePrice : pkg.nonAcPackagePrice;
      const total = Math.round(base * 1.05);
      return {
        total,
        breakdown: `${pkg.name} (${isAc ? 'AC' : 'Non-AC'}) • Base ₹${base} + 5% GST`,
      };
    }

    if (code === 'AIRPORT_BUSINESS') {
      const base = isAc ? cat.acBaseFare : cat.nonAcBaseFare;
      const rate = isAc ? cat.acRatePerKm : cat.nonAcRatePerKm;
      const extraKm = Math.max(0, dist - cat.baseIncludedKm);
      const toll = cat.airportTollFee || 250;
      const total = Math.round((base + extraKm * rate + toll) * 1.05);
      return { total, breakdown: `Est. ${dist} km + BLR Airport Toll (₹${toll}) + 5% GST` };
    }

    if (code === 'OUTSTATION') {
      const rate = isAc ? cat.acRatePerKm : cat.nonAcRatePerKm;
      const isRound = this.bookingForm.controls.outstationType.value === 'ROUND_TRIP';
      const billableKm = Math.max(isRound ? dist * 2 : dist, cat.outstationMinKmPerDay || 250);
      const total = Math.round((billableKm * rate + (cat.driverBataPerDay || 400)) * 1.05);
      return {
        total,
        breakdown: `Min ${billableKm} km @ ₹${rate}/km + Driver Bata ₹${cat.driverBataPerDay}/day`,
      };
    }

    const base = isAc ? cat.acBaseFare : cat.nonAcBaseFare;
    const rate = isAc ? cat.acRatePerKm : cat.nonAcRatePerKm;
    const extraKm = Math.max(0, dist - cat.baseIncludedKm);
    const total = Math.round((base + extraKm * rate) * 1.05);
    return {
      total,
      breakdown: `Est. ${dist} km (Base ₹${base} for ${cat.baseIncludedKm}km + ₹${rate}/km)`,
    };
  });

  ngOnInit() {
    this.formSub = this.bookingForm.valueChanges.subscribe(() => {
      this.formTick.update((n) => n + 1);
    });

    this.masterApi.getServices().subscribe((res) => {
      this.services.set(res);
      this.formTick.update((n) => n + 1);
    });
    this.masterApi.getCategories().subscribe((res) => {
      this.categories.set(res);
      this.formTick.update((n) => n + 1);
    });
    this.masterApi.getRentalPackages().subscribe((res) => {
      this.rentalPackages.set(res);
      this.formTick.update((n) => n + 1);
    });
    this.refreshTripsAndStats();
  }

  ngAfterViewInit() {
    this.initMap();
  }

  ngOnDestroy() {
    this.formSub?.unsubscribe();
    this.map?.remove();
  }

  switchTab(tab: 'BOOK' | 'MY_TRIPS' | 'CANCELLATIONS') {
    this.activeTab.set(tab);
    if (tab === 'BOOK') setTimeout(() => this.initMap(), 50);
  }

  onServiceChange() {
    if (this.selectedServiceCode() === 'PERSONAL_TRIP') {
      this.bookingForm.controls.bookingCategory.setValue('PERSONAL');
    }
    this.formTick.update((n) => n + 1);
  }

  private initMap() {
    if (!this.mapContainer?.nativeElement) return;
    this.map?.remove();
    this.map = L.map(this.mapContainer.nativeElement).setView([12.9716, 77.5946], 12);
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
    this.formTick.update((n) => n + 1);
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
        this.map.setView([sug.lat, sug.lng], 13);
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
        this.map.setView([sug.lat, sug.lng], 13);
      }
    }

    const p = this.pickupCoords();
    const d = this.dropCoords();
    if (p && d) {
      this.locationApi
        .calculateDrivingRoute(p, d)
        .subscribe((metrics) => this.routeMetrics.set(metrics));
    }
  }

  submitBooking() {
    if (this.bookingForm.invalid) return;
    this.submitting.set(true);
    this.errorMsg.set('');

    const raw = this.bookingForm.getRawValue();
    const pickupIso = new Date(`${raw.journeyDate}T${raw.pickupTimeOnly}:00`).toISOString();
    const code = this.selectedServiceCode();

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
        estimatedDistanceKm: this.routeMetrics()?.distanceKm || 12,
        rentalPackageId: code === 'INTRACITY_ROUND' ? raw.rentalPackageId || undefined : undefined,
        flightNumber: code === 'AIRPORT_BUSINESS' ? raw.flightNumber || undefined : undefined,
        outstationType: code === 'OUTSTATION' ? raw.outstationType : undefined,
        returnDate: code === 'OUTSTATION' ? raw.returnDate : undefined,
        subscriptionEndDate: code === 'CORPORATE_DAILY' ? raw.subscriptionEndDate : undefined,
        dailyShiftType: code === 'CORPORATE_DAILY' ? raw.dailyShiftType : undefined,
        returnPickupTimeOnly: code === 'CORPORATE_DAILY' ? raw.returnPickupTimeOnly : undefined,
        skipWeekends: Boolean(raw.skipWeekends),
        skipWeekdays: code === 'CORPORATE_DAILY' && raw.skipWeekends ? [0, 6] : [],
      })
      .subscribe({
        next: (trip) => {
          this.submitting.set(false);
          this.toastMsg.set(
            `Booking confirmed! Reference: ${trip.tripCode} (Est. Fare: ₹${trip.estimatedFare})`,
          );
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
