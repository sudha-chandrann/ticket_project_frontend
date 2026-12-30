import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from './auth';
import { Notice } from './models';
import { Tickets } from './tickets';

@Service()
export class Notifications {
  private http = inject(HttpClient);
  private auth = inject(Auth);
  private tickets = inject(Tickets);
  private router = inject(Router);
  version = signal(0);
  items = signal<Notice[]>([]);
  unread = signal(0);
  toast = signal('');

  private socket?: WebSocket;
  private retry?: ReturnType<typeof setTimeout>;

  start() {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    this.socket = new WebSocket(`${protocol}://${location.host}/ws`);

    this.socket.onopen = () => {
      this.socket?.send(this.auth.wsToken);
      this.refresh();
    };
    this.socket.onmessage = (event) => {
      this.toast.set(JSON.parse(event.data).text);
      setTimeout(() => this.toast.set(''), 5000);
      this.refresh();
    };
    this.socket.onclose = () => this.reconnect();
  }

  stop() {
    clearTimeout(this.retry);
    if (this.socket) this.socket.onclose = null;
    this.socket?.close();
    this.items.set([]);
    this.unread.set(0);
    this.tickets.items.set([]);
  }

  load() {
    this.http
      .get<{ unread: number; items: Notice[] }>('/api/notifications/')
      .subscribe((r) => {
        this.items.set(r.items);
        this.unread.set(r.unread);
      });
  }

  markOne(id: number) {
    this.http.post(`/api/notifications/${id}/read/`, {}).subscribe(() => this.load());
  }

  markRead() {
    this.http.post('/api/notifications/read/', {}).subscribe(() => this.load());
  }

  private refresh() {
    this.load();
    this.tickets.load();
    this.version.update((v) => v + 1);
  }

  // get a fresh token, then connect again
  private reconnect() {
    this.retry = setTimeout(() => {
      this.auth.check().subscribe({
        next: (user) => (user ? this.start() : this.router.navigateByUrl('/login')),
        error: () => this.reconnect(),
      });
    }, 3000);
  }
}