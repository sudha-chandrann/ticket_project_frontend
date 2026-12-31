import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { errorText } from '../../core/models';

interface Registration {
  id: number; username: string; name: string;
  email: string; department: string; joined: string;
}

@Component({
  selector: 'app-approvals',
  imports: [DatePipe],
  template: `
    <h1>Employee registrations</h1>
    <p>
      @for (s of statuses; track s) {
        <button class="btn" [class.outline]="status() !== s" (click)="load(s)">{{ s }}</button>
      }
    </p>
    <p class="error" role="alert">{{ error() }}</p>
    @for (r of items(); track r.id) {
      <div class="card row">
        <div>
          <strong>{{ r.name || r.username }}</strong> ({{ r.username }})
          <div class="muted">{{ r.email }} · {{ r.department }} · {{ r.joined | date: 'medium' }}</div>
        </div>
        <div>
          @if (status() !== 'approved') {
            <button class="btn" (click)="decide(r.id, 'approve')">Approve</button>
          }
          @if (status() !== 'rejected') {
            <button class="btn danger" (click)="decide(r.id, 'reject')">Reject</button>
          }
        </div>
      </div>
    } @empty { <div class="card">No {{ status() }} registrations.</div> }
  `,
})

export class Approvals {
  private http = inject(HttpClient);
  statuses = ['pending', 'approved', 'rejected'];
  status = signal('pending');
  items = signal<Registration[]>([]);
  error = signal('');

  constructor() { this.load('pending'); }

  load(status: string) {
    this.status.set(status);
    this.items.set([]);
    this.error.set('');
    this.http.get<Registration[]>(`/api/admin/registrations/?status=${status}`).subscribe({
      next: (items) => this.items.set(items),
      error: (e) => this.error.set(errorText(e)),
    });
  }

  decide(id: number, action: 'approve' | 'reject') {
    this.http.post(`/api/admin/registrations/${id}/${action}/`, {}).subscribe({
      next: () => this.load(this.status()),
      error: (e) => this.error.set(errorText(e)),
    });
  }
}