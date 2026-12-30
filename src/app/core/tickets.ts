import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Ticket, TicketComment, TicketInput, User } from './models';

@Service()
export class Tickets {
  private http = inject(HttpClient);
  items = signal<Ticket[]>([]);

  load() {
    this.http.get<Ticket[]>('/api/tickets/').subscribe((t) => this.items.set(t));
  }

  get(id: string) {
    return this.http.get<Ticket>(`/api/tickets/${id}/`);
  }

  employees() {
    return this.http.get<User[]>('/api/employees/');
  }

  create(data: Partial<TicketInput>) {
    return this.http.post<Ticket>('/api/tickets/', data);
  }

  update(id: string, data: Partial<TicketInput>) {
    return this.http.put<Ticket>(`/api/tickets/${id}/`, data);
  }

  remove(id: number) {
    return this.http.delete(`/api/tickets/${id}/`);
  }

  comments(id: string) {
    return this.http.get<TicketComment[]>(`/api/tickets/${id}/comments/`);
  }

  addComment(id: string, text: string) {
    return this.http.post<TicketComment>(`/api/tickets/${id}/comments/`, { text });
  }
}