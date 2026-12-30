import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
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
  private auth = inject(Auth);

  id = input<string>();
  form = signal<TicketInput>({
    title: '', description: '', status: 'open', priority: 'medium',
    assigned_to: null, resolution: '',
  });
  editable = signal<string[]>([]);
  employees = signal<User[]>([]);
  error = signal('');

  ngOnInit() {
    this.tickets.employees().subscribe((e) => this.employees.set(e));
    const id = this.id();
    if (!id) {
      const fields = ['title', 'description', 'priority', 'assigned_to'];
      this.editable.set(this.auth.user()?.is_admin ? [...fields, 'status'] : fields);
      return;
    }
    this.tickets.get(id).subscribe({
      next: (ticket) => {
        if (!ticket.editable.length) {
          this.router.navigate(['/tickets', id]);
          return;
        }
        this.form.set(ticket);
        this.editable.set(ticket.editable);
      },
      error: () => this.router.navigateByUrl('/tickets'),
    });
  }

  can(field: string) {
    return this.editable().includes(field);
  }

  save() {
    // send only the fields this person may change
    const data = Object.fromEntries(
      Object.entries(this.form()).filter(([key]) => this.can(key)),
    ) as Partial<TicketInput>;
    const id = this.id();
    const request = id ? this.tickets.update(id, data) : this.tickets.create(data);
    request.subscribe({
      next: (t) => this.router.navigate(['/tickets', t.id]),
      error: (e) => this.error.set(errorText(e)),
    });
  }
}