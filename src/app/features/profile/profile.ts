import { Component, inject } from '@angular/core';
import { Auth } from '../../core/auth';

@Component({
  selector: 'app-profile',
  template: `
    <h1>Profile</h1>
    <div class="card">
      <h2>{{ auth.user()?.username }}</h2>
      <span class="badge">{{ auth.user()?.role }}</span>
    </div>
  `,
})
export class Profile {
  auth = inject(Auth);
}