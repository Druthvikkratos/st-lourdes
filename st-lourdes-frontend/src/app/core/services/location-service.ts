import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, of, map, switchMap, catchError } from 'rxjs';

export interface LocationSuggestion {
  label: string;
  lat: number;
  lng: number;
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
}
