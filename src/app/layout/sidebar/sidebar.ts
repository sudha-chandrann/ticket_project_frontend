import { Component, OnDestroy, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Auth } from '../../core/auth';
import { Notifications } from '../../core/notifications';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="sidebar" [class.collapsed]="collapsed()">
      <button (click)="collapsed.set(!collapsed())" aria-label="Toggle menu">
        <span class="icon">☰</span><strong class="label">Ticket Desk</strong>
      </button>
      @for (l of links; track l.path) {
        <a [routerLink]="l.path" routerLinkActive="active"
           [routerLinkActiveOptions]="{ exact: true }" [title]="l.name">
          <span class="icon">{{ l.icon }}</span><span class="label">{{ l.name }}</span>
          @if (l.path === '/notifications' && notifications.unread()) {
            <span class="count">{{ notifications.unread() }}</span>
          }
        </a>
      }
      <button class="logout" (click)="logout()" title="Logout">
        <span class="icon">⏻</span><span class="label">Logout</span>
      </button>
    </nav>
  `,
})
export class Sidebar implements OnDestroy {
  notifications = inject(Notifications);
  private auth = inject(Auth);
  private router = inject(Router);
  collapsed = signal(matchMedia('(max-width: 760px)').matches);
  links = [
    { path: '/', icon: '▦', name: 'Dashboard' },
    { path: '/tickets', icon: '≡', name: 'All Tickets' },
    { path: '/tickets/new', icon: '＋', name: 'Create Ticket' },
    { path: '/my-tickets', icon: '★', name: 'My Tickets' },
    { path: '/notifications', icon: '🔔', name: 'Notifications' },
    { path: '/assistant', icon: '✦', name: 'AI Assistant' },
    { path: '/profile', icon: '☺', name: 'Profile' },
     ...(this.auth.user()?.is_admin ? [{ path: '/approvals', icon: '✔', name: 'Approvals' }] : []),
  ];

  constructor() { this.notifications.start(); }
  ngOnDestroy() { this.notifications.stop(); }

  logout() {
    this.auth.logout().subscribe(() => this.router.navigateByUrl('/login'));
  }
}