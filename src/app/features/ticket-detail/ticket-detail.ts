import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Tickets } from '../../core/tickets';

@Component({
  selector: 'app-ticket-detail',
  imports: [RouterLink],
  template: `
    @if (ticket(); as t) {
      <div class="card">
        <h1>#{{ t.id }} {{ t.title }}</h1>
        <p>
          <span class="badge">{{ t.status.replace('_', ' ') }}</span>
          <span class="badge" [class.high]="t.priority === 'high'">{{ t.priority }}</span>
        </p>
        <p style="white-space: pre-wrap">{{ t.description || 'No description.' }}</p>
        <p class="muted">Created by {{ t.created_by }} · Assigned to {{ t.assignee || 'nobody' }}</p>
        <a class="btn" [routerLink]="['/tickets', t.id, 'edit']">Edit</a>
        @if (t.created_by_id === auth.user()?.id) {
          <button class="btn danger" (click)="remove(t.id)">Delete</button>
        }
      </div>
    } @else {
      <div class="card">Loading, or this ticket isn’t available. <a routerLink="/tickets">Back to tickets</a></div>
    }
  `,
})
export class TicketDetail {
  auth = inject(Auth);
  private tickets = inject(Tickets);
  private router = inject(Router);
  id = input.required<string>();
  ticket = computed(() => this.tickets.items().find((t) => t.id === Number(this.id())));

  constructor() { this.tickets.load(); }

  remove(id: number) {
    if (confirm('Delete this ticket?')) {
      this.tickets.remove(id).subscribe(() => this.router.navigateByUrl('/tickets'));
    }
  }
}