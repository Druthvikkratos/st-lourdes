import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth-service';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const isApi = req.url.startsWith(environment.apiUrl);
  const apiReq = isApi ? req.clone({ withCredentials: true }) : req;

  return next(apiReq).pipe(
    catchError((err) => {
      const isAuthCall = req.url.includes('/auth/login') || req.url.includes('/auth/me') || req.url.includes('/auth/register');
      if (err.status === 401 && isApi && !isAuthCall) auth.clearSession();
      return throwError(() => err);
    }),
  );
};
