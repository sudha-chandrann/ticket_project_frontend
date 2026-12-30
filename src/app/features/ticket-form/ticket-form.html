import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Notifications } from '../../core/notifications';

@Component({
  selector: 'app-notifications-page',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="row">
      <h1>Notifications</h1>
      <button class="btn" (click)="notifications.markRead()">Mark all as read</button>
    </div>
    @for (n of notifications.items(); track n.id) {
      <div class="card row" [class.unread]="!n.is_read">
        <div>
          {{ n.text }}<br>
          <a [routerLink]="['/tickets', n.ticket_id]">Ticket #{{ n.ticket_id }}</a>
          <span class="muted"> · {{ n.created_at | date: 'medium' }}</span>
        </div>
        @if (!n.is_read) {
          <button class="btn outline" (click)="notifications.markOne(n.id)">Mark as read</button>
        }
      </div>
    } @empty { <div class="card">No notifications yet.</div> }
  `,
})
export class NotificationsPage {
  notifications = inject(Notifications);
  constructor() { this.notifications.load(); }
}