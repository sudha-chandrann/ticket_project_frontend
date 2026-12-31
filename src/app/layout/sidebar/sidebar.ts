import { Component, OnDestroy, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  LucideBell, LucideBot, LucideCirclePlus, LucideDynamicIcon, LucideFileText,
  LucideLayoutDashboard, LucideList, LucideLogOut, LucideMenu, LucideShieldCheck,
  LucideTicket, LucideUser, LucideUserCheck,
} from '@lucide/angular';
import { Auth } from '../../core/auth';
import { DocChats } from '../../core/doc-chats';
import { Notifications } from '../../core/notifications';

@Component({
  selector: 'app-sidebar',
  imports: [
    RouterLink, RouterLinkActive,
    LucideDynamicIcon, LucideLogOut, LucideMenu, LucideTicket,
  ],
  template: `
    <nav class="sidebar" [class.collapsed]="collapsed()">
      <button (click)="collapsed.set(!collapsed())" aria-label="Toggle menu">
        <svg lucideMenu class="icon"></svg>
        <svg lucideTicket class="icon label"></svg>
        <strong class="label">Ticket Desk</strong>
      </button>

      @for (l of links; track l.path) {
        <a [routerLink]="l.path" routerLinkActive="active"
           [routerLinkActiveOptions]="{ exact: true }" [title]="l.name">
          <svg [lucideIcon]="l.icon" class="icon"></svg>
          <span class="label">{{ l.name }}</span>
          @if (l.path === '/notifications' && notifications.unread()) {
            <span class="count">{{ notifications.unread() }}</span>
          }
        </a>
      }

      @for (c of docs.chats(); track c.id) {
        <a class="chat-link" [routerLink]="['/pdf-chat', c.id]" routerLinkActive="active" [title]="c.title">
          <span class="label">{{ c.title }}</span>
        </a>
      }

      <button class="logout" (click)="logout()" title="Logout">
        <svg lucideLogOut class="icon"></svg>
        <span class="label">Logout</span>
      </button>
    </nav>
  `,
})
export class Sidebar implements OnDestroy {
  notifications = inject(Notifications);
  docs = inject(DocChats);
  private auth = inject(Auth);
  private router = inject(Router);
  collapsed = signal(matchMedia('(max-width: 760px)').matches);

  links = [
    { path: '/', icon: LucideLayoutDashboard, name: 'Dashboard' },
    { path: '/tickets', icon: LucideList, name: 'All Tickets' },
    { path: '/tickets/new', icon: LucideCirclePlus, name: 'Create Ticket' },
    { path: '/my-tickets', icon: LucideUserCheck, name: 'My Tickets' },
    { path: '/notifications', icon: LucideBell, name: 'Notifications' },
    { path: '/assistant', icon: LucideBot, name: 'AI Assistant' },
    { path: '/profile', icon: LucideUser, name: 'Profile' },
    ...(this.auth.user()?.is_admin
      ? [{ path: '/approvals', icon: LucideShieldCheck, name: 'Approvals' }]
      : []),
    { path: '/pdf-chat', icon: LucideFileText, name: 'PDF Chat' },
  ];

  constructor() {
    this.notifications.start();
    this.docs.load();
  }

  ngOnDestroy() {
    this.notifications.stop();
    this.docs.chats.set([]); // the next user must not see these titles
  }

  logout() {
    this.auth.logout().subscribe(() => this.router.navigateByUrl('/login'));
  }
}