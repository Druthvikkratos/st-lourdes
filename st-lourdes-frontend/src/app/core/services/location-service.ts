import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, of, map, switchMap, catchError } from 'rxjs';

export interface LocationSuggestion {
  label: string;
  lat: number;
  lng: number;
}

export interface RouteMetrics {
  distanceKm: number;
  durationMins: number;
}

@Service()
export class LocationService {
  private http = inject(HttpClient);

  searchPlaces(query: string): Observable<LocationSuggestion[]> {
    const trimmed = query.trim();
    if (trimmed.length < 3) return of([]);

    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=13.0827&lon=80.2707&limit=5`;

    return this.http.get<any>(photonUrl).pipe(
      map((res) =>
        (res?.features || []).map((f: any) => {
          const props = f.properties || {};
          const parts = [props.name, props.street, props.district, props.city, props.state].filter(
            Boolean,
          );
          return {
            label: Array.from(new Set(parts)).join(', '),
            lat: f.geometry?.coordinates?.[1],
            lng: f.geometry?.coordinates?.[0],
          };
        }),
      ),
      switchMap((results) => (results.length > 0 ? of(results) : this.searchNomination(trimmed))),
      catchError(() => this.searchNomination(trimmed)),
    );
  }

  private searchNomination(query: string): Observable<LocationSuggestion[]> {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=5&q=${encodeURIComponent(query)}`;
    return this.http.get<any[]>(nomUrl).pipe(
      map((items) =>
        (items || []).map((item) => ({
          label: item.display_name,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
        })),
      ),
      catchError(() => of([])),
    );
  }

  reverseGeocode(lat: number, lng: number): Observable<string> {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    return this.http.get<any>(url).pipe(
      map((res) => res?.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`),
      catchError(() => of(`${lat.toFixed(5)}, ${lng.toFixed(5)}`)),
    );
  }

  // Free OSRM Driving Distance Calculator (Swappable to Google Distance Matrix later)
  calculateDrivingRoute(
    pickup: { lat: number; lng: number },
    drop: { lat: number; lng: number },
  ): Observable<RouteMetrics> {
    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${drop.lng},${drop.lat}?overview=false`;
    return this.http.get<any>(url).pipe(
      map((res) => {
        const route = res?.routes?.[0];
        if (!route) throw new Error('No route');
        return {
          distanceKm: Number((route.distance / 1000).toFixed(1)),
          durationMins: Math.max(10, Math.round(route.duration / 60)),
        };
      }),
      catchError(() => {
        // Haversine straight-line * 1.3 road factor fallback
        const km = this.haversineKm(pickup.lat, pickup.lng, drop.lat, drop.lng) * 1.3;
        return of({
          distanceKm: Number(Math.max(2, km).toFixed(1)),
          durationMins: Math.max(15, Math.round(km * 3)),
        });
      }),
    );
  }

  private haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRad = (v: number) => (v * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
}
