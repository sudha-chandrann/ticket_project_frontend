import { HttpErrorResponse } from '@angular/common/http';

export interface User {
  id: number;
  username: string;
  role?: 'user' | 'employee';
  is_admin?: boolean;
}

export interface RegisterData {
  account_type: string;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  password1: string;
  password2: string;
}
export interface TicketInput {
  title: string;
  description: string;
  status: string;
  priority: string;
  assigned_to: number | null;
  resolution: string;
}

export interface Ticket extends TicketInput {
  id: number;
  created_by_id: number;
  created_by: string;
  assignee: string | null;
  editable: string[];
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

export interface TicketComment {
  id: number;
  author: string;
  text: string;
  created_at: string;
}