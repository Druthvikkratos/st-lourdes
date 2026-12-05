import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth-service';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { LoginResponse } from '../../../core/models/user.model';
import { environment } from '../../../../environments/environment';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-login-component',
  styleUrl: './login-component.css',
  templateUrl: './login-component.html',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);

  mode = signal<'LOGIN' | 'REGISTER'>('LOGIN');
  loading = signal(false);
  errorMsg = signal('');
  showPassword = signal(false);

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  registerForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    employeeId: ['', Validators.required],
    mobile: ['', Validators.required],
    companyName: [''],
    department: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  ngOnInit() {
    if (this.route.snapshot.queryParamMap.get('mode') === 'register') {
      this.mode.set('REGISTER');
    }
  }

  fillDemo(email: string) {
    this.loginForm.patchValue({ email, password: 'Password@123' });
  }

  onLogin() {
    if (this.loginForm.invalid) return;
    this.loading.set(true);
    this.errorMsg.set('');

    const { email, password } = this.loginForm.getRawValue();
    this.auth.login(email, password).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.auth.redirectByRole(res.user);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.message || 'Unable to login. Check credentials.');
      },
    });
  }

  onRegister() {
    if (this.registerForm.invalid) return;
    this.loading.set(true);
    this.errorMsg.set('');
    this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/register`, this.registerForm.getRawValue())
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          localStorage.setItem('stl_access_token', res.accessToken);
          localStorage.setItem('stl_current_user', JSON.stringify(res.user));
          this.auth.currentUser.set(res.user);
          this.auth.redirectByRole(res.user);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMsg.set(err?.error?.message || 'Registration failed');
        },
      });
  }
}
