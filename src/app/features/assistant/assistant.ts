import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, afterRenderEffect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { errorText } from '../../core/models';

interface ChatMessage {
  id: number;
  question: string;
  answer: string;
}

@Component({
  selector: 'app-assistant',
  imports: [FormsModule],
  template: `
    <div class="row">
      <h1>AI Assistant</h1>
      <button class="btn outline" (click)="clear()" [disabled]="busy()">Clear history</button>
    </div>

    <div class="card chat">
      @for (m of messages(); track m.id) {
        <div class="bubble me">{{ m.question }}</div>
        <div class="bubble">{{ m.answer }}</div>
      } @empty {
        @if (!busy()) { <p class="muted">Try: Show my pending tickets.</p> }
      }
      @if (pending()) { <div class="bubble me">{{ pending() }}</div> }
      @if (busy()) { <div class="bubble muted" role="status">Thinking…</div> }
      <div #end></div>
    </div>

    <p class="error" role="alert">{{ error() }}</p>
    <form class="chat-form" (ngSubmit)="send()">
      <input name="question" [(ngModel)]="question" maxlength="500"
             placeholder="Ask about your tickets" aria-label="Question" autocomplete="off">
      <button class="btn" type="submit" [disabled]="busy()">Send</button>
    </form>
  `,
})
export class Assistant {
  private http = inject(HttpClient);
  private end = viewChild<ElementRef<HTMLElement>>('end');
  messages = signal<ChatMessage[]>([]);
  pending = signal('');
  busy = signal(true);
  error = signal('');
  question = '';

  constructor() {
    this.http.get<ChatMessage[]>('/api/assistant/history/').subscribe({
      next: (m) => { this.messages.set(m); this.busy.set(false); },
      error: (e) => { this.error.set(errorText(e)); this.busy.set(false); },
    });

    // keep the newest message in view
    afterRenderEffect(() => {
      this.messages();
      this.pending();
      this.end()?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
  }

  send() {
    const question = this.question.trim();
    if (!question || this.busy()) return;

    this.question = '';
    this.error.set('');
    this.pending.set(question);
    this.busy.set(true);

    this.http.post<ChatMessage>('/api/assistant/chat/', { question }).subscribe({
      next: (m) => { this.messages.update((list) => [...list, m]); this.done(); },
      error: (e) => {
        this.question = question; // let the user try again
        this.error.set(errorText(e));
        this.done();
      },
    });
  }

  clear() {
    if (!confirm('Delete your chat history?')) return;
    this.http.delete('/api/assistant/history/').subscribe({
      next: () => this.messages.set([]),
      error: (e) => this.error.set(errorText(e)),
    });
  }

  private done() {
    this.pending.set('');
    this.busy.set(false);
  }
}