import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth-service';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminMasterService, CreateUserPayload } from '../../core/services/admin-master-service';
import {
  VehicleCategory,
  Vehicle,
  ServiceType,
  RentalPackage,
} from '../../core/models/fleet.model';
import { User } from '../../core/models/user.model';
import { TripService } from '../../core/services/trip-service';
import { Trip, TripStatus } from '../../core/models/trip.model';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Chip } from '../../shared/ui/chip/chip';
import { interval } from 'rxjs';
import { AdminReports } from './reports/admin-reports/admin-reports';

@Component({
  imports: [ReactiveFormsModule, DatePipe, Chip, AdminReports],
  selector: 'app-admin-dashboard',
  styleUrl: './admin-dashboard.css',
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard {
  auth = inject(AuthService);
  private api = inject(AdminMasterService);
  private tripsApi = inject(TripService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);

  activeTab = signal<'DISPATCH' | 'REPORTS' | 'TARIFFS' | 'FLEET' | 'USERS' | 'SERVICES'>(
    'DISPATCH',
  );
  trips = signal<Trip[]>([]);
  tripFilter = signal<'ALL' | TripStatus>('ALL');
  selectedTripForAssign = signal<Trip | null>(null);
  availableVehicles = signal<Vehicle[]>([]);
  availableDrivers = signal<User[]>([]);
  loadingResources = signal(false);
  assigning = signal(false);

  categories = signal<VehicleCategory[]>([]);
  vehicles = signal<Vehicle[]>([]);
  users = signal<User[]>([]);
  services = signal<ServiceType[]>([]);
  toastMsg = signal('');
  errorMsg = signal('');

  rentalPackages = signal<RentalPackage[]>([]);
  editingCategory = signal<VehicleCategory | null>(null);
  uploadedProfileUrl = signal<string | null>(null);
  uploadedDocUrl = signal<string | null>(null);

  lastUpdated = signal<Date | null>(null);
  tripSearch = signal('');

  driverCount = computed(() => this.users().filter((u) => u.role === 'DRIVER').length);
  pendingTripsCount = computed(() => this.trips().filter((t) => t.status === 'PENDING').length);
  filteredTrips = computed(() => {
    const f = this.tripFilter();
    const q = this.tripSearch().trim().toLowerCase();
    return this.trips().filter(
      (t) =>
        (f === 'ALL' || t.status === f) &&
        (!q ||
          [
            t.tripCode,
            t.employee?.name,
            t.employee?.employeeId,
            t.pickupAddress,
            t.dropAddress,
            t.driver?.name,
            t.vehicle?.vehicleNo,
          ].some((v) => (v || '').toLowerCase().includes(q))),
    );
  });

  private sameDay(iso?: string | null) {
    return !!iso && new Date(iso).toDateString() === new Date().toDateString();
  }

  stats = computed(() => {
    const trips = this.trips();
    const allDrivers = this.users().filter((u) => u.role === 'DRIVER');
    const drivers = allDrivers.filter((u) => u.isActive);
    const vehicles = this.vehicles();

    const onRide = trips.filter((t) => t.status === 'IN_PROGRESS');
    const upcoming = trips.filter((t) => t.status === 'ASSIGNED' || t.status === 'DRIVER_ARRIVED');
    const ids = (list: Trip[], k: 'driverId' | 'vehicleId') =>
      new Set(list.map((t) => t[k]).filter(Boolean));

    const busyDrivers = ids([...onRide, ...upcoming], 'driverId');
    const busyVehicles = ids([...onRide, ...upcoming], 'vehicleId');
    const available = vehicles.filter((v) => v.isAvailable).length;
    const onDuty = drivers.filter((d) => d.isOnDuty).length;

    return {
      pending: trips.filter((t) => t.status === 'PENDING').length,
      upcoming: upcoming.length,
      onRide: onRide.length,
      completedToday: trips.filter(
        (t) => t.status === 'COMPLETED' && this.sameDay(t.tripCompletedAt),
      ).length,
      cancelledToday: trips.filter((t) => t.status === 'CANCELLED' && this.sameDay(t.cancelledAt))
        .length,
      totalTrips: trips.length,

      driversOnDuty: onDuty,
      driversOnRide: ids(onRide, 'driverId').size,
      driversFree: drivers.filter((d) => d.isOnDuty && !busyDrivers.has(d.id)).length,
      driversOffDuty: drivers.length - onDuty,
      driversTotal: allDrivers.length,
      driversDisabled: allDrivers.length - drivers.length,

      vehiclesAvailable: available,
      vehiclesOnTrip: ids(onRide, 'vehicleId').size,
      vehiclesBooked: ids(upcoming, 'vehicleId').size,
      vehiclesFree: Math.max(
        0,
        vehicles.filter((v) => v.isAvailable && !busyVehicles.has(v.id)).length,
      ),
      vehiclesMaintenance: vehicles.length - available,
      vehiclesTotal: vehicles.length,
    };
  });

  employeeCount = computed(() => this.users().filter((u) => u.role === 'EMPLOYEE').length);

  assignForm = this.fb.nonNullable.group({
    vehicleId: ['', Validators.required],
    driverId: ['', Validators.required],
  });

  vehicleForm = this.fb.nonNullable.group({
    vehicleName: ['', Validators.required],
    vehicleNo: ['', Validators.required],
    categoryId: ['', Validators.required],
    acType: ['AC' as 'AC' | 'NON_AC', Validators.required],
  });

  userForm = this.fb.nonNullable.group({
    role: ['EMPLOYEE' as 'ADMIN' | 'EMPLOYEE' | 'DRIVER', Validators.required],
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', Validators.required],
    password: ['Password@123', [Validators.required, Validators.minLength(6)]],
    companyName: [''],
    employeeId: [''],
    department: [''],
    licenseNo: [''],
  });

  serviceForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    code: ['', Validators.required],
  });

  tariffForm = this.fb.nonNullable.group({
    baseIncludedKm: [4],
    acBaseFare: [200],
    acRatePerKm: [16],
    nonAcBaseFare: [160],
    nonAcRatePerKm: [13],
    outstationMinKmPerDay: [250],
    driverBataPerDay: [400],
    airportTollFee: [250],
    nightAllowance: [150],
    waitingChargePerMin: [2],
    freeWaitingMins: [15],
  });

  rentalForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    categoryId: ['', Validators.required],
    includedHours: [4, Validators.required],
    includedKm: [40, Validators.required],
    acPackagePrice: [1100, Validators.required],
    nonAcPackagePrice: [950, Validators.required],
    extraHourRate: [150, Validators.required],
    extraKmRate: [15, Validators.required],
  });

  refreshLive() {
    this.tripsApi.getAllTripsForAdmin().subscribe((res) => {
      this.trips.set(res);
      this.lastUpdated.set(new Date());
    });
    this.api.getUsers().subscribe((res) => this.users.set(res));
    this.api.getVehicles().subscribe((res) => this.vehicles.set(res));
  }

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((p) => {
      const tab = p.get('tab');
      if (tab === 'REPORTS') this.openReportsTab();
      else if (tab === 'TARIFFS') this.openTariffsTab();
      else if (tab === 'DISPATCH' || tab === 'FLEET' || tab === 'USERS' || tab === 'SERVICES')
        this.activeTab.set(tab);
    });
    // keep the status scan live (WebSockets replace this in the live-tracking step)
    interval(30_000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (this.activeTab() === 'DISPATCH' && !this.selectedTripForAssign()) this.refreshLive();
      });
  }

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    this.tripsApi.getAllTripsForAdmin().subscribe((res) => {
      this.trips.set(res);
      this.lastUpdated.set(new Date());
    });
    this.api.getCategories().subscribe((res) => this.categories.set(res));
    this.api.getVehicles().subscribe((res) => this.vehicles.set(res));
    this.api.getUsers().subscribe((res) => this.users.set(res));
    this.api.getServices().subscribe((res) => this.services.set(res));
  }

  openAssignPanel(trip: Trip) {
    this.selectedTripForAssign.set(trip);
    this.loadingResources.set(true);
    this.assignForm.reset({
      vehicleId: trip.vehicleId || '',
      driverId: trip.driverId || '',
    });

    this.tripsApi.getAvailableResources(trip.id).subscribe({
      next: (res) => {
        this.availableVehicles.set(res.vehicles);
        this.availableDrivers.set(res.drivers);
        this.loadingResources.set(false);
      },
      error: (err) => {
        this.loadingResources.set(false);
        this.errorMsg.set(err?.error?.message || 'Unable to load available vehicles and drivers');
      },
    });
  }

  closeAssignPanel() {
    this.selectedTripForAssign.set(null);
    this.availableVehicles.set([]);
    this.availableDrivers.set([]);
  }

  submitAssignment() {
    const target = this.selectedTripForAssign();
    if (!target || this.assignForm.invalid) return;

    this.assigning.set(true);
    const { vehicleId, driverId } = this.assignForm.getRawValue();

    this.tripsApi.assignTrip(target.id, vehicleId, driverId).subscribe({
      next: (updatedTrip) => {
        this.assigning.set(false);
        this.trips.update((list) => list.map((t) => (t.id === updatedTrip.id ? updatedTrip : t)));
        this.toastMsg.set(
          `Assigned ${updatedTrip.vehicle?.vehicleNo} & Driver ${updatedTrip.driver?.name} to ${updatedTrip.tripCode}. Start OTP: ${updatedTrip.startOtp}`,
        );
        this.closeAssignPanel();
      },
      error: (err) => {
        this.assigning.set(false);
        this.errorMsg.set(err?.error?.message || 'Assignment failed');
      },
    });
  }

  openReportsTab() {
    this.activeTab.set('REPORTS');
  }

  addVehicle() {
    if (this.vehicleForm.invalid) return;
    this.api.createVehicle(this.vehicleForm.getRawValue()).subscribe({
      next: (v) => {
        this.vehicles.update((list) => [v, ...list]);
        this.vehicleForm.reset({ vehicleName: '', vehicleNo: '', categoryId: '', acType: 'AC' });
        this.toastMsg.set('Vehicle added to fleet successfully.');
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to add vehicle'),
    });
  }

  toggleVehicle(id: string) {
    this.api.toggleVehicle(id).subscribe((updated) => {
      this.vehicles.update((list) => list.map((v) => (v.id === id ? updated : v)));
    });
  }

  addUser() {
    if (this.userForm.invalid) return;
    const raw = this.userForm.getRawValue();

    const payload: CreateUserPayload = {
      role: raw.role,
      name: raw.name,
      email: raw.email,
      mobile: raw.mobile,
      password: raw.password,
      profilePhotoUrl: this.uploadedProfileUrl() || undefined,
      companyName: raw.role === 'EMPLOYEE' ? raw.companyName || undefined : undefined,
      employeeId: raw.role === 'EMPLOYEE' ? raw.employeeId || undefined : undefined,
      department: raw.role === 'EMPLOYEE' ? raw.department || undefined : undefined,
      officeIdPhotoUrl: raw.role === 'EMPLOYEE' ? this.uploadedDocUrl() || undefined : undefined,
      licenseNo: raw.role === 'DRIVER' ? raw.licenseNo || undefined : undefined,
      licensePhotoUrl: raw.role === 'DRIVER' ? this.uploadedDocUrl() || undefined : undefined,
    };

    this.api.createUser(payload).subscribe({
      next: (u) => {
        this.users.update((list) => [u, ...list]);
        this.userForm.reset({
          role: 'EMPLOYEE',
          name: '',
          email: '',
          mobile: '',
          password: 'Password@123',
          employeeId: '',
          department: '',
          licenseNo: '',
        });
        this.uploadedProfileUrl.set(null);
        this.uploadedDocUrl.set(null);
        this.toastMsg.set('Account created successfully.');
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to create user'),
    });
  }

  toggleUser(id: string) {
    this.api.toggleUserActive(id).subscribe((updated) => {
      this.users.update((list) => list.map((u) => (u.id === id ? updated : u)));
    });
  }

  addService() {
    if (this.serviceForm.invalid) return;
    this.api.createService(this.serviceForm.getRawValue()).subscribe({
      next: (s) => {
        this.services.update((list) => [...list, s]);
        this.serviceForm.reset();
        this.toastMsg.set('Travel service added.');
      },
      error: (err) => this.errorMsg.set(err?.error?.message || 'Failed to add service'),
    });
  }

  toggleService(id: string) {
    this.api.toggleService(id).subscribe((updated) => {
      this.services.update((list) => list.map((s) => (s.id === id ? updated : s)));
    });
  }

  openTariffsTab() {
    this.activeTab.set('TARIFFS');
    this.api.getRentalPackages().subscribe((res) => this.rentalPackages.set(res));
  }

  startEditTariff(cat: VehicleCategory) {
    this.editingCategory.set(cat);
    this.tariffForm.patchValue(cat);
  }

  saveTariff() {
    const target = this.editingCategory();
    if (!target) return;
    this.api.updateCategoryTariff(target.id, this.tariffForm.getRawValue()).subscribe((updated) => {
      this.categories.update((list) => list.map((c) => (c.id === updated.id ? updated : c)));
      this.editingCategory.set(null);
      this.toastMsg.set(`Tariff updated for ${updated.name}.`);
    });
  }

  addRentalPackage() {
    if (this.rentalForm.invalid) return;
    this.api.createRentalPackage(this.rentalForm.getRawValue()).subscribe((pkg) => {
      this.rentalPackages.update((list) => [...list, pkg]);
      this.rentalForm.reset({
        name: '',
        categoryId: '',
        includedHours: 4,
        includedKm: 40,
        acPackagePrice: 1100,
        nonAcPackagePrice: 950,
        extraHourRate: 150,
        extraKmRate: 15,
      });
      this.toastMsg.set('Round rental package added.');
    });
  }

  removeRentalPackage(id: string) {
    this.api.deleteRentalPackage(id).subscribe(() => {
      this.rentalPackages.update((list) => list.filter((p) => p.id !== id));
    });
  }

  onUploadDoc(event: Event, kind: 'PROFILE' | 'DOC') {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.api.uploadDocument(file).subscribe({
      next: (res) => {
        if (kind === 'PROFILE') this.uploadedProfileUrl.set(res.url);
        else this.uploadedDocUrl.set(res.url);
        this.toastMsg.set('Photo uploaded successfully.');
      },
      error: () => this.errorMsg.set('Image upload failed (max 5MB).'),
    });
  }
}
