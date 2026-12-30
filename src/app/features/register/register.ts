import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { errorText } from '../../core/models';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
})
export class Register {
  private auth = inject(Auth);

  data = {
    account_type: 'user',
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    department: '',
    password1: '',
    password2: '',
  };

  error = signal('');
  sent = signal(false);
  busy = signal(false);

  submit() {
    this.busy.set(true);
    this.error.set('');

    this.auth.register(this.data).subscribe({
      next: () => this.sent.set(true),
      error: (e) => {
        this.error.set(errorText(e));
        this.busy.set(false);
      },
    });
  }
}
