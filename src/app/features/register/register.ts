import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { errorText } from '../../core/models';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
})
export class Register {
  private auth = inject(Auth);
  private router = inject(Router);
  data = { username: '', email: '', password1: '', password2: '' };
  error = signal('');

  submit() {
    this.auth.register(this.data).subscribe({
      next: () => this.router.navigateByUrl('/login'),
      error: (e) => this.error.set(errorText(e)),
    });
  }
}