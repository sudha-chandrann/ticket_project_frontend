import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth-guard';
import { Dashboard } from './features/dashboard/dashboard';
import { Login } from './features/login/login';
import { NotificationsPage } from './features/notifications-page/notifications-page';
import { Profile } from './features/profile/profile';
import { Register } from './features/register/register';
import { TicketDetail } from './features/ticket-detail/ticket-detail';
import { TicketForm } from './features/ticket-form/ticket-form';
import { TicketList } from './features/ticket-list/ticket-list';
import { Assistant } from './features/assistant/assistant';
import { Approvals } from './features/approvals/approvals';
import { PdfChat } from './features/pdf-chat/pdf-chat';

export const routes: Routes = [
  { path: 'login', component: Login, canActivate: [guestGuard] },
  { path: 'register', component: Register, canActivate: [guestGuard] },
  { path: '', component: Dashboard, canActivate: [authGuard] },
  { path: 'tickets', component: TicketList, canActivate: [authGuard] },
  { path: 'my-tickets', component: TicketList, canActivate: [authGuard], data: { mine: true } },
  { path: 'tickets/new', component: TicketForm, canActivate: [authGuard] },
  { path: 'tickets/:id', component: TicketDetail, canActivate: [authGuard] },
  { path: 'tickets/:id/edit', component: TicketForm, canActivate: [authGuard] },
  { path: 'notifications', component: NotificationsPage, canActivate: [authGuard] },
  { path: 'profile', component: Profile, canActivate: [authGuard] },
  { path: 'assistant', component: Assistant, canActivate: [authGuard] },
  { path: 'approvals', component: Approvals, canActivate: [adminGuard] },
  { path: 'pdf-chat', component: PdfChat, canActivate: [authGuard] },
  { path: 'pdf-chat/:id', component: PdfChat, canActivate: [authGuard] },
  { path: '**', redirectTo: '' },
];