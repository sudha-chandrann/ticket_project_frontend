import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { TicketComment, errorText } from '../../core/models';
import { Notifications } from '../../core/notifications';
import { Tickets } from '../../core/tickets';

@Component({
  selector: 'app-ticket-detail',
  imports: [RouterLink, FormsModule, DatePipe],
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
        @if (t.editable.length) {
          <a class="btn" [routerLink]="['/tickets', t.id, 'edit']">Update</a>
        }
        @if (auth.user()?.is_admin) {
          <button class="btn danger" (click)="remove(t.id)">Delete</button>
        }
      </div>

      <div class="card">
        <h3>Resolution</h3>
        <p style="white-space: pre-wrap">{{ t.resolution || 'Not recorded yet.' }}</p>
      </div>

      <div class="card">
        <h3>Comments</h3>
        @for (c of comments(); track c.id) {
          <p style="white-space: pre-wrap"><strong>{{ c.author }}</strong>
            <span class="muted">· {{ c.created_at | date: 'medium' }}</span><br>{{ c.text }}</p>
        } @empty { <p class="muted">No comments yet.</p> }

        <form (ngSubmit)="send()">
          <textarea name="text" rows="3" maxlength="2000" [(ngModel)]="text"
            aria-label="Comment" placeholder="Write a comment"></textarea>
          <p class="error" role="alert">{{ error() }}</p>
          <button class="btn" type="submit" [disabled]="busy()">Add comment</button>
        </form>
      </div>
    } @else {
      <div class="card">Loading, or this ticket isn’t available. <a routerLink="/tickets">Back</a></div>
    }
  `,
})
export class TicketDetail {
  auth = inject(Auth);
  private tickets = inject(Tickets);
  private router = inject(Router);
  private notifications = inject(Notifications);
  id = input.required<string>();
  ticket = computed(() => this.tickets.items().find((t) => t.id === Number(this.id())));
  comments = signal<TicketComment[]>([]);
  error = signal('');
  busy = signal(false);
  text = '';

  constructor() {
    this.tickets.load();
    // reload comments when the page opens and when a notification arrives
    effect(() => {
      this.notifications.version();
      this.tickets.comments(this.id()).subscribe({
        next: (c) => this.comments.set(c),
        error: () => this.comments.set([]),
      });
    });
  }

  send() {
    const text = this.text.trim();
    if (!text || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.tickets.addComment(this.id(), text).subscribe({
      next: (c) => {
        this.comments.update((list) => [...list, c]);
        this.text = '';
        this.busy.set(false);
      },
      error: (e) => { this.error.set(errorText(e)); this.busy.set(false); },
    });
  }

  remove(id: number) {
    if (confirm('Delete this ticket?')) {
      this.tickets.remove(id).subscribe(() => this.router.navigateByUrl('/tickets'));
    }
  }
}