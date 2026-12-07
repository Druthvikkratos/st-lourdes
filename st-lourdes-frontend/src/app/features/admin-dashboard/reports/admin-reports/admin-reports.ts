import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal, WritableSignal } from '@angular/core';
import { Chip } from '../../../../shared/ui/chip/chip';
import { Trip } from '../../../../core/models/trip.model';
import { TripService, MonthlyReportResponse } from '../../../../core/services/trip-service';

type SortKey =
  | 'tripCode'
  | 'pickupTime'
  | 'employee'
  | 'service'
  | 'vehicle'
  | 'driver'
  | 'status'
  | 'waiting'
  | 'amount';
const uniq = (a: (string | null | undefined)[]) =>
  [...new Set(a.filter((x): x is string => !!x))].sort();

@Component({
  imports: [DatePipe, DecimalPipe, Chip],
  selector: 'app-admin-reports',
  styleUrl: './admin-reports.css',
  templateUrl: './admin-reports.html',
})
export class AdminReports {
  private tripsApi = inject(TripService);

  private now = new Date();
  months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  years = [this.now.getFullYear() - 2, this.now.getFullYear() - 1, this.now.getFullYear()];
  month = signal(this.now.getMonth() + 1);
  year = signal(this.now.getFullYear());

  report = signal<MonthlyReportResponse | null>(null);
  loading = signal(false);
  error = signal('');

  search = signal('');
  status = signal('');
  booking = signal('');
  service = signal('');
  cancelType = signal('');
  driver = signal('');
  vehicle = signal('');
  from = signal('');
  to = signal('');
  sortKey = signal<SortKey>('pickupTime');
  sortDir = signal<'asc' | 'desc'>('desc');
  page = signal(1);
  pageSize = signal(10);
  filtersOpen = signal(false);

  rows = computed(() => this.report()?.trips ?? []);
  serviceOptions = computed(() => uniq(this.rows().map((t) => t.serviceType?.name)));
  driverOptions = computed(() => uniq(this.rows().map((t) => t.driver?.name)));
  vehicleOptions = computed(() => uniq(this.rows().map((t) => t.vehicle?.vehicleNo)));

  filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.status(),
      bk = this.booking(),
      sv = this.service();
    const ct = this.cancelType(),
      dr = this.driver(),
      ve = this.vehicle();
    const from = this.from() ? new Date(this.from() + 'T00:00:00').getTime() : null;
    const to = this.to() ? new Date(this.to() + 'T23:59:59').getTime() : null;

    return this.rows().filter((t) => {
      const ts = new Date(t.pickupTime).getTime();
      if (st && t.status !== st) return false;
      if (bk && t.bookingCategory !== bk) return false;
      if (sv && t.serviceType?.name !== sv) return false;
      if (ct && (t.cancellationType || 'NONE') !== ct) return false;
      if (dr && t.driver?.name !== dr) return false;
      if (ve && t.vehicle?.vehicleNo !== ve) return false;
      if (from !== null && ts < from) return false;
      if (to !== null && ts > to) return false;
      if (q) {
        const hay = [
          t.tripCode,
          t.employee?.name,
          t.employee?.department,
          t.employee?.employeeId,
          t.driver?.name,
          t.vehicle?.vehicleNo,
          t.serviceType?.name,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  sorted = computed(() => {
    const k = this.sortKey();
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    return [...this.filtered()].sort((a, b) => {
      const x = this.val(a, k),
        y = this.val(b, k);
      return (x < y ? -1 : x > y ? 1 : 0) * dir;
    });
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.sorted().length / this.pageSize())));
  safePage = computed(() => Math.min(this.page(), this.totalPages()));
  paged = computed(() =>
    this.sorted().slice((this.safePage() - 1) * this.pageSize(), this.safePage() * this.pageSize()),
  );
  pageStart = computed(() =>
    this.sorted().length ? (this.safePage() - 1) * this.pageSize() + 1 : 0,
  );
  pageEnd = computed(() => Math.min(this.safePage() * this.pageSize(), this.sorted().length));

  kpi = computed(() => {
    const r = this.filtered();
    const done = r.filter((t) => t.status === 'COMPLETED');
    return {
      total: r.length,
      completed: done.length,
      active: r.filter((t) =>
        ['PENDING', 'ASSIGNED', 'DRIVER_ARRIVED', 'IN_PROGRESS'].includes(t.status),
      ).length,
      free: r.filter((t) => t.cancellationType === 'FREE').length,
      chargeable: r.filter((t) => t.cancellationType === 'CHARGEABLE').length,
      waiting: r.reduce((s, t) => s + (t.waitingCharges || 0), 0),
      revenue: done.reduce((s, t) => s + (t.finalTotalAmount || 0), 0),
    };
  });

  activeFilters = computed(() => {
    const list: { label: string; clear: () => void }[] = [];
    const add = (label: string, sig: WritableSignal<string>) => {
      if (sig()) list.push({ label: `${label}: ${sig()}`, clear: () => this.set(sig, '') });
    };
    add('Search', this.search);
    add('From', this.from);
    add('To', this.to);
    add('Status', this.status);
    add('Billing', this.booking);
    add('Service', this.service);
    add('Cancel', this.cancelType);
    add('Driver', this.driver);
    add('Vehicle', this.vehicle);
    return list;
  });

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.tripsApi.getMonthlyReport(this.month(), this.year()).subscribe({
      next: (r) => {
        this.report.set(r);
        this.loading.set(false);
        this.page.set(1);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(e?.error?.message || 'Failed to load report');
      },
    });
  }

  set(sig: WritableSignal<string>, v: string) {
    sig.set(v);
    this.page.set(1);
  }

  clearAll() {
    [
      this.search,
      this.status,
      this.booking,
      this.service,
      this.cancelType,
      this.driver,
      this.vehicle,
      this.from,
      this.to,
    ].forEach((s) => s.set(''));
    this.page.set(1);
  }

  sortBy(k: SortKey) {
    if (this.sortKey() === k) this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    else {
      this.sortKey.set(k);
      this.sortDir.set('asc');
    }
  }
  icon(k: SortKey) {
    return this.sortKey() !== k
      ? 'bi-chevron-expand'
      : this.sortDir() === 'asc'
        ? 'bi-arrow-up'
        : 'bi-arrow-down';
  }

  amount(t: Trip) {
    return t.finalTotalAmount || t.estimatedFare || 0;
  }

  private val(t: Trip, k: SortKey): string | number {
    switch (k) {
      case 'tripCode':
        return t.tripCode;
      case 'pickupTime':
        return new Date(t.pickupTime).getTime();
      case 'employee':
        return (t.employee?.name || '').toLowerCase();
      case 'service':
        return t.serviceType?.name || '';
      case 'vehicle':
        return t.vehicle?.vehicleNo || '';
      case 'driver':
        return (t.driver?.name || '').toLowerCase();
      case 'status':
        return t.status;
      case 'waiting':
        return t.waitingCharges || 0;
      case 'amount':
        return this.amount(t);
    }
  }

  exportCsv() {
    const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = [
      'Trip Code',
      'Pickup Time',
      'Employee',
      'Employee ID',
      'Department',
      'Billing',
      'Service',
      'Passengers',
      'Vehicle No',
      'Driver',
      'Status',
      'Cancellation',
      'Waiting (INR)',
      'Amount (INR)',
    ];
    const body = this.sorted().map((t) =>
      [
        t.tripCode,
        q(new Date(t.pickupTime).toLocaleString()),
        q(t.employee?.name),
        t.employee?.employeeId || '',
        q(t.employee?.department),
        t.bookingCategory,
        q(t.serviceType?.name),
        t.passengerCount,
        t.vehicle?.vehicleNo || '',
        q(t.driver?.name),
        t.status,
        t.cancellationType || '',
        t.waitingCharges || 0,
        this.amount(t),
      ].join(','),
    );

    const csv = '\uFEFF' + [head.join(','), ...body].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `St_Lourdes_Report_${this.year()}-${String(this.month()).padStart(2, '0')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
