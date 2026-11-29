import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, of, map } from 'rxjs';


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

    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=13.0827&lon=80.2707&limit=5`;
    return this.http.get<any>(url).pipe(
      map((res) =>
        (res?.features || []).map((f: any) => {
          const props = f.properties || {};
          const parts = [props.name, props.street, props.district, props.city, props.state].filter(Boolean);
          return {
            label: Array.from(new Set(parts)).join(', '),
            lat: f.geometry?.coordinates?.[1],
            lng: f.geometry?.coordinates?.[0],
          };
        }),
      ),
    );
  }
}
