import { Pipe, PipeTransform } from '@angular/core';
import { marked } from 'marked';

marked.use({
  renderer: {
    html: () => '',
    image: () => '',
    link({ tokens }) {
      return this.parser.parseInline(tokens);
    },
  },
});

@Pipe({ name: 'markdown' })
export class MarkdownPipe implements PipeTransform {
  transform(text: string): string {
    return marked.parse(text, { async: false });
  }
}