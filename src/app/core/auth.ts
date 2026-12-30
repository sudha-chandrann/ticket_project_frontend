import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { map, tap } from 'rxjs';
import { User } from './models';

@Service()
export class Auth {
  private http = inject(HttpClient);
  user = signal<User | null>(null);
  wsToken = '';

  check() {
    return this.http.get<{ user: User | null; ws_token?: string }>('/api/me/').pipe(
      tap((r) => {
        this.user.set(r.user);
        this.wsToken = r.ws_token ?? '';
      }),
      map((r) => r.user),
    );
  }

  login(username: string, password: string) {
    return this.http.post('/api/auth/login/', { username, password });
  }

  register(data: { username: string; email: string; password1: string; password2: string }) {
    return this.http.post('/api/auth/register/', data);
  }

  logout() {
    return this.http.post('/api/auth/logout/', {}).pipe(tap(() => this.user.set(null)));
  }
}