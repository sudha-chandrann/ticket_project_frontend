import { HttpErrorResponse } from '@angular/common/http';

export interface User {
  id: number;
  username: string;
  role?: 'user' | 'employee';
}

export interface TicketInput {
  title: string;
  description: string;
  status: string;
  priority: string;
  assigned_to: number | null;
}

export interface Ticket extends TicketInput {
  id: number;
  created_by_id: number;
  created_by: string;
  assignee: string | null;
}

export interface Notice {
  id: number;
  ticket_id: number;
  text: string;
  is_read: boolean;
  created_at: string;
}

export function errorText(response: HttpErrorResponse): string {
  const error = response.error?.error;
  if (typeof error === 'string') return error;
  if (error) return Object.values(error as Record<string, string[]>).flat().join(' ');
  return 'Something went wrong. Is the server running?';
}