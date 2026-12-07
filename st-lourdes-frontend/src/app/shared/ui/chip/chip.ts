import { Component, computed, input } from '@angular/core';

const MAP: Record<string, [string, string, string]> = {
  PENDING: ['chip-warn', 'bi-hourglass-split', 'Pending'],
  ASSIGNED: ['chip-violet', 'bi-person-check-fill', 'Assigned'],
  DRIVER_ARRIVED: ['chip-teal', 'bi-geo-alt-fill', 'Arrived'],
  IN_PROGRESS: ['chip-coral', 'bi-speedometer2', 'On ride'],
  COMPLETED: ['chip-green', 'bi-check-circle-fill', 'Completed'],
  CANCELLED: ['chip-red', 'bi-x-circle-fill', 'Cancelled'],
  FREE: ['chip-green', 'bi-gift-fill', 'Free'],
  CHARGEABLE: ['chip-red', 'bi-cash-coin', 'Chargeable'],
  AC: ['chip-teal', 'bi-snow', 'AC'],
  NON_AC: ['chip-slate', 'bi-wind', 'Non-AC'],
  AVAILABLE: ['chip-green', 'bi-check-circle-fill', 'Available'],
  MAINTENANCE: ['chip-warn', 'bi-tools', 'Maintenance'],
  ACTIVE: ['chip-green', 'bi-check-circle-fill', 'Active'],
  DISABLED: ['chip-slate', 'bi-slash-circle-fill', 'Disabled'],
  HIDDEN: ['chip-slate', 'bi-eye-slash-fill', 'Hidden'],
  ADMIN: ['chip-violet', 'bi-shield-lock-fill', 'Admin'],
  EMPLOYEE: ['chip-teal', 'bi-person-badge-fill', 'Employee'],
  DRIVER: ['chip-coral', 'bi-steering-wheel', 'Driver'],
  PUBLIC: ['chip-slate', 'bi-person-fill', 'Traveller'],
  CORPORATE: ['chip-violet', 'bi-building', 'Corporate'],
  PERSONAL: ['chip-teal', 'bi-person-heart', 'Personal'],
};

@Component({
  imports: [],
  selector: 'app-chip',
  styleUrl: './chip.css',
  templateUrl: './chip.html',
})
export class Chip {
  value = input<string | null | undefined>();
  m = computed(() => MAP[this.value() ?? ''] ?? null);
}
