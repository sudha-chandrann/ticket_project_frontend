import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TicketInput, User, errorText } from '../../core/models';
import { Tickets } from '../../core/tickets';

@Component({
  selector: 'app-ticket-form',
  imports: [FormsModule, RouterLink],
  templateUrl: './ticket-form.html',
})
export class TicketForm implements OnInit {
  private tickets = inject(Tickets);
  private router = inject(Router);

  id = input<string>(); // from the URL, empty for a new ticket
  form = signal<TicketInput>({
    title: '', description: '', status: 'open', priority: 'medium', assigned_to: null,
  });
  employees = signal<User[]>([]);
  error = signal('');

  ngOnInit() {
    this.tickets.employees().subscribe((e) => this.employees.set(e));
    const id = this.id();
    if (id) {
      this.tickets.get(id).subscribe({
        next: (ticket) => this.form.set(ticket),
        error: () => this.router.navigateByUrl('/tickets'),
      });
    }
  }

  save() {
    const id = this.id();
    const request = id
      ? this.tickets.update(id, this.form())
      : this.tickets.create(this.form());

    request.subscribe({
      next: () => this.router.navigateByUrl('/tickets'),
      error: (e) => this.error.set(errorText(e)),
    });
  }
}