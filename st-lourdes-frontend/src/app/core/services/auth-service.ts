import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, LoginResponse } from '../models/user.model';

@Service()
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly TOKEN_KEY = 'stl_access_token';
  private readonly USER_KEY = 'stl_current_user';

  currentUser = signal<User | null>(null);
  isAuthenticated = computed(() => !!this.currentUser());

  restoreSession() {
    // one-time cleanup of the old insecure storage
    localStorage.removeItem('stl_access_token');
    localStorage.removeItem('stl_current_user');

    return this.http.get<User>(`${environment.apiUrl}/auth/me`).pipe(
      tap((u) => this.currentUser.set(u)),
      catchError(() => {
        this.currentUser.set(null);
        return of(null);
      }),
    );
  }

  login(email: string, password: string) {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(
        tap((res) => {
          this.currentUser.set(res.user);
        }),
      );
  }

  register(payload: { name: string; email: string; mobile: string; password: string }) {
    return this.http
      .post<{ user: User }>(`${environment.apiUrl}/auth/register`, payload)
      .pipe(tap((res) => this.currentUser.set(res.user)));
  }

  logout() {
    this.http
      .post(`${environment.apiUrl}/auth/logout`, {})
      .pipe(catchError(() => of(null)))
      .subscribe(() => this.clearSession());
  }

  clearSession() {
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  redirectByRole(user: User) {
    if (user.role === 'ADMIN') this.router.navigate(['/admin']);
    else if (user.role === 'DRIVER') this.router.navigate(['/driver']);
    else this.router.navigate(['/employee']); // EMPLOYEE and PUBLIC share the booking portal for now
  }
}
