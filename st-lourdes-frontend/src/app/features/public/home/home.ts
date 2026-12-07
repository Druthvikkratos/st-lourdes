import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth-service';

@Component({
  imports: [RouterLink],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {
  auth = inject(AuthService);

  menuOpen = signal(false);

  serviceCards = [
    {
      title: 'Intracity Pick & Drop',
      icon: 'bi-sign-turn-right-fill',
      desc: 'Quick point-to-point city rides across Bengaluru with transparent base + per-km AC/Non-AC fares.',
    },
    {
      title: 'Intracity Round Package',
      icon: 'bi-arrow-repeat',
      desc: 'Flexible 4 Hr / 40 Km and 8 Hr / 80 Km hourly packages for multi-stop meetings and errands.',
    },
    {
      title: 'Airport Business Trips',
      icon: 'bi-airplane-fill',
      desc: 'On-time Kempegowda International Airport (BLR) pickups & drops with flight tracking and toll clarity.',
    },
    {
      title: 'Intercity / Outstation',
      icon: 'bi-map-fill',
      desc: 'One-way and multi-day round trips across Karnataka, Tamil Nadu & Kerala with clear daily km & driver bata.',
    },
    {
      title: 'Corporate Daily Package',
      icon: 'bi-building-check',
      desc: 'Automated monthly employee login/logout commute rosters with consolidated company GST billing.',
    },
    {
      title: 'Personal Family & Friends',
      icon: 'bi-people-fill',
      desc: 'Comfortable sedans, SUVs, Tempo Travellers, and buses for weddings, pilgrimages, and weekend getaways.',
    },
  ];

  fleetCards = [
    {
      name: 'Hatchback & Sedan',
      seats: '4 + 1 Seats',
      note: 'Swift Dzire, Etios, Tigor (AC / Non-AC)',
      img: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=600&q=80',
    },
    {
      name: 'SUV XL & XL+',
      seats: '6+1 & 7+1 Seats',
      note: 'Innova Crysta, Ertiga for business & family',
      img: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=600&q=80',
    },
    {
      name: 'Tempo Traveller',
      seats: '9 / 12 / 17 / 20 + 1',
      note: 'Push-back seats for team outings & tours',
      img: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=600&q=80',
    },
    {
      name: 'Minibus & Luxury Bus',
      seats: '21 to 49 + 1 Seats',
      note: 'Large corporate events & group excursions',
      img: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80',
    },
  ];
}
