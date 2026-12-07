import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterOutlet, RouterLink, NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/services/auth-service';

interface NavItem {
  label: string;
  icon: string;
  path: string;
  tab: string;
}

const NAV: Record<string, NavItem[]> = {
  ADMIN: [
    { label: 'Dispatch', icon: 'bi-send-check-fill', path: '/admin', tab: 'DISPATCH' },
    { label: 'Reports', icon: 'bi-bar-chart-fill', path: '/admin', tab: 'REPORTS' },
    { label: 'Fleet', icon: 'bi-car-front-fill', path: '/admin', tab: 'FLEET' },
    { label: 'People', icon: 'bi-people-fill', path: '/admin', tab: 'USERS' },
    { label: 'Tariffs', icon: 'bi-currency-rupee', path: '/admin', tab: 'TARIFFS' },
    { label: 'Services', icon: 'bi-briefcase-fill', path: '/admin', tab: 'SERVICES' },
  ],
  EMPLOYEE: [
    { label: 'Book', icon: 'bi-plus-circle-fill', path: '/employee', tab: 'BOOK' },
    { label: 'My Trips', icon: 'bi-journal-check', path: '/employee', tab: 'MY_TRIPS' },
    { label: 'Cancellations', icon: 'bi-x-octagon-fill', path: '/employee', tab: 'CANCELLATIONS' },
  ],
  DRIVER: [
    { label: 'Active Rides', icon: 'bi-steering-wheel', path: '/driver', tab: 'ACTIVE' },
    { label: 'Completed', icon: 'bi-check2-all', path: '/driver', tab: 'COMPLETED' },
  ],
};

NAV['PUBLIC'] = NAV['EMPLOYEE'];

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Transport Admin',
  EMPLOYEE: 'Corporate Traveller',
  DRIVER: 'Chauffeur',
  PUBLIC: 'Traveller',
};

@Component({
  imports: [RouterOutlet, RouterLink],
  selector: 'app-shell',
  styleUrl: './shell.css',
  templateUrl: './shell.html',
})
export class Shell {
  auth = inject(AuthService);
  private router = inject(Router);

  sheet = signal<'NONE' | 'MORE' | 'PROFILE'>('NONE');

  private url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  items = computed(() => NAV[this.auth.currentUser()?.role ?? 'PUBLIC'] ?? []);
  bottomItems = computed(() => (this.items().length > 5 ? this.items().slice(0, 4) : this.items()));
  moreItems = computed(() => (this.items().length > 5 ? this.items().slice(4) : []));

  private tree = computed(() => this.router.parseUrl(this.url()));
  private currentPath = computed(
    () =>
      '/' +
      this.tree()
        .root.children['primary']?.segments.map((s) => s.path)
        .join('/'),
  );
  private currentTab = computed(() => (this.tree().queryParams['tab'] as string) ?? null);

  isActive(item: NavItem) {
    if (item.path !== this.currentPath()) return false;
    const tab = this.currentTab() ?? this.items()[0]?.tab;
    return item.tab === tab;
  }

  moreActive = computed(() => this.moreItems().some((i) => this.isActive(i)));
  title = computed(() => this.items().find((i) => this.isActive(i))?.label ?? 'St. Lourde’s');
  initials = computed(() =>
    (this.auth.currentUser()?.name ?? '?')
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );
  roleLabel = computed(() => ROLE_LABEL[this.auth.currentUser()?.role ?? 'PUBLIC']);

  close() {
    this.sheet.set('NONE');
  }
  logout() {
    this.close();
    this.auth.logout();
  }
}
