import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DocChatDetail, DocChats } from '../../core/doc-chats';
import { errorText } from '../../core/models';
import { MarkdownPipe } from '../../core/markdown.pipe';
@Component({
  selector: 'app-pdf-chat',
  imports: [FormsModule, RouterLink, MarkdownPipe],  templateUrl: './pdf-chat.html',
})
export class PdfChat {
  docs = inject(DocChats);
  private router = inject(Router);
  id = input<string>(); // from the URL

  chat = signal<DocChatDetail | null>(null);
  uploading = signal(false);
  thinking = signal(false);
  pending = signal('');
  error = signal('');
  question = '';

  constructor() {
    // runs again each time another chat is opened
    effect((onCleanup) => {
      const id = this.id();
      this.chat.set(null);
      this.error.set('');
      this.pending.set('');
      this.thinking.set(false);
      this.uploading.set(false);
      this.question = '';
      if (!id) return;

      const request = this.docs.get(id).subscribe({
        next: (c) => this.chat.set(c),
        error: (e) => this.error.set(errorText(e)),
      });
      onCleanup(() => request.unsubscribe());
    });
  }

  create() {
    this.docs.create().subscribe({
      next: (c) => {
        this.docs.load();
        this.router.navigate(['/pdf-chat', c.id]);
      },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  upload(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = ''; // allows choosing the same file again
    const id = this.id();
    if (!id || !files.length) return;

    this.uploading.set(true);
    this.error.set('');
    this.docs.upload(id, files).subscribe({
      next: () => this.reload(id),
      error: (e) => {
        if (this.id() !== id) return;
        this.error.set(errorText(e));
        this.uploading.set(false);
      },
    });
  }

  send() {
    const id = this.id();
    const question = this.question.trim();
    if (!id || !question || this.thinking()) return;

    this.question = '';
    this.error.set('');
    this.pending.set(question);
    this.thinking.set(true);

    this.docs.ask(id, question).subscribe({
      next: () => { this.docs.load(); this.reload(id); },
      error: (e) => {
        if (this.id() !== id) return; // another chat is open now
        this.question = question;
        this.error.set(errorText(e));
        this.pending.set('');
        this.thinking.set(false);
      },
    });
  }

  remove() {
    const id = this.id();
    if (!id || !confirm('Delete this chat, its messages and its PDFs?')) return;
    this.docs.remove(id).subscribe({
      next: () => { this.docs.load(); this.router.navigateByUrl('/pdf-chat'); },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  hasReadyFile() {
    return !!this.chat()?.documents.some((d) => d.status === 'ready');
  }

  private reload(id: string) {
    this.docs.get(id).subscribe({
      next: (c) => {
        if (this.id() !== id) return;
        this.chat.set(c);
        this.pending.set('');
        this.thinking.set(false);
        this.uploading.set(false);
      },
      error: (e) => this.error.set(errorText(e)),
    });
  }
}