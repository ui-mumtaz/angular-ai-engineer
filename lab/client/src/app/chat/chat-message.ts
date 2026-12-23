import { Component, input } from '@angular/core';
import { Message } from './message';

@Component({
  selector: 'app-chat-message',
  template: `
    @let m = message();
    <h3>{{ m.role === 'user' ? 'You' : 'Assistant' }}</h3>
    <p class="text">{{ m.text }}</p>
    @if (m.role === 'assistant') {
      @if (m.state === 'waiting') { <p class="note">Thinking…</p> }
      @if (m.state === 'writing') { <span class="caret" aria-hidden="true">▍</span> }
      @if (m.note) { <p class="note">{{ m.note }}</p> }
    }
  `,
  styles: `
    :host { display:block; margin-bottom:14px; }
    h3 { margin:0 0 4px; font-size:13px; color:#a78bfa; }
    p { margin:0; } .text { white-space:pre-wrap; overflow-wrap:anywhere; }
    .note { color:#fbbf24; font-size:14px; } .caret { color:#22d3ee; }
  `,
})
export class ChatMessageView {
  readonly message = input.required<Message>();
}
