import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Auth } from './core/auth';
import { Notifications } from './core/notifications';
import { Sidebar } from './layout/sidebar/sidebar';
@Component({
  imports: [RouterOutlet, Sidebar],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  auth = inject(Auth);
  notifications = inject(Notifications);
}
