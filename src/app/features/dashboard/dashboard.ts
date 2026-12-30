import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Tickets } from '../../core/tickets';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  template: `
    <h1>Welcome, {{ auth.user()?.username }}</h1>
    <div class="stats">
      @for (s of stats(); track s.name) {
        <div class="card"><span class="muted">{{ s.name }}</span><strong>{{ s.value }}</strong></div>
      }
    </div>
    <div class="card">
      <h3>Recent tickets</h3>
      @for (t of tickets.items().slice(0, 5); track t.id) {
        <p class="row">
          <a [routerLink]="['/tickets', t.id]">#{{ t.id }} {{ t.title }}</a>
          <span class="badge">{{ t.status.replace('_', ' ') }}</span>
        </p>
      } @empty { <p class="muted">No tickets yet.</p> }
    </div>
  `,
})
export class Dashboard {
  auth = inject(Auth);
  tickets = inject(Tickets);
  stats = computed(() => {
    const all = this.tickets.items();
    const count = (status: string) => all.filter((t) => t.status === status).length;
    return [
      { name: 'Total', value: all.length },
      { name: 'Open', value: count('open') },
      { name: 'In progress', value: count('in_progress') },
      { name: 'Resolved', value: count('resolved') },
      { name: 'Assigned to me', value: all.filter((t) => t.assigned_to === this.auth.user()?.id).length },
    ];
  });

  constructor() { this.tickets.load(); }
}