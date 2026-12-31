import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';

export interface DocChat { id: number; title: string; }
export interface PdfFile { id: number; name: string; pages: number; status: string; }
export interface Source { n: number; name: string; page: number; }
export interface PdfMessage { id: number; question: string; answer: string; sources: Source[]; }
export interface DocChatDetail extends DocChat { documents: PdfFile[]; messages: PdfMessage[]; }

@Service()
export class DocChats {
  private http = inject(HttpClient);
  private url = '/api/docchat/chats/';
  chats = signal<DocChat[]>([]);

  load() {
    this.http.get<DocChat[]>(this.url).subscribe({
      next: (c) => this.chats.set(c),
      error: () => this.chats.set([]),
    });
  }

  get(id: string) {
    return this.http.get<DocChatDetail>(`${this.url}${id}/`);
  }

  create() {
    return this.http.post<DocChat>(this.url, {});
  }

  remove(id: string) {
    return this.http.delete(`${this.url}${id}/`);
  }

  upload(id: string, files: File[]) {
    const data = new FormData();
    files.forEach((file) => data.append('files', file));
    return this.http.post<PdfFile[]>(`${this.url}${id}/documents/`, data);
  }

  ask(id: string, question: string) {
    return this.http.post<PdfMessage>(`${this.url}${id}/ask/`, { question });
  }
}