import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Tickets } from '../../core/tickets';

@Component({
  selector: 'app-ticket-list',
  imports: [RouterLink],
  template: `
    <div class="row">
      <h1>{{ mine() ? 'My Tickets' : 'All Tickets' }}</h1>
      <a class="btn" routerLink="/tickets/new">＋ New ticket</a>
    </div>
    <div class="filters">
      <input placeholder="Search title" aria-label="Search" (input)="search.set($any($event.target).value)">
      <select aria-label="Status" (change)="status.set($any($event.target).value)">
        <option value="">All statuses</option>
        <option value="open">Open</option>
        <option value="in_progress">In Progress</option>
        <option value="resolved">Resolved</option>
        <option value="closed">Closed</option>
      </select>
    </div>
    @for (t of visible(); track t.id) {
      <div class="card row">
        <div>
          <a [routerLink]="['/tickets', t.id]"><strong>#{{ t.id }} {{ t.title }}</strong></a>
          <div class="muted">By {{ t.created_by }} · Assigned to {{ t.assignee || 'nobody' }}</div>
        </div>
        <div>
          <span class="badge">{{ t.status.replace('_', ' ') }}</span>
          <span class="badge" [class.high]="t.priority === 'high'">{{ t.priority }}</span>
        </div>
      </div>
    } @empty { <div class="card">No tickets found.</div> }
  `,
})
export class TicketList {
  private auth = inject(Auth);
  private tickets = inject(Tickets);
  mine = input<boolean>();
  search = signal('');
  status = signal('');
  visible = computed(() => {
    const me = this.auth.user()?.id;
    return this.tickets.items().filter((t) =>
      (!this.mine() || t.assigned_to === me || t.created_by_id === me) &&
      (!this.status() || t.status === this.status()) &&
      t.title.toLowerCase().includes(this.search().toLowerCase()),
    );
  });

  constructor() { this.tickets.load(); }
}