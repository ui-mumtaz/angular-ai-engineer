import { Component, computed, input, output } from '@angular/core';
import { ListenButton } from '../voice/listen-button';
import { Message, canRetry } from './message';

@Component({
  selector: 'app-chat-message',
  imports: [ListenButton],
  template: `
    @let m = message();
    <h3>{{ m.role === 'user' ? 'You' : 'Assistant' }}</h3>
    <p class="text">{{ m.text }}</p>
    @if (m.role === 'assistant') {
      @if (m.state === 'waiting') { <p class="note">Thinking…</p> }
      @if (m.state === 'writing') { <span class="caret" aria-hidden="true">▍</span> }
      @if (m.note) { <p class="note">{{ m.note }}</p> }
      @if (m.trimmed) { <p class="hint">This conversation is long. The assistant no longer sees its oldest messages.</p> }
      @if (m.state === 'complete') { <app-listen-button [text]="m.text" /> }
      @if (last() && retryable()) { <button type="button" (click)="retry.emit()">Try again</button> }
    }
  `,
  styles: `
    :host { display:block; margin-bottom:14px; }
    h3 { margin:0 0 4px; font-size:13px; color:#a78bfa; }
    p { margin:0; } .text { white-space:pre-wrap; overflow-wrap:anywhere; }
    .note { color:#fbbf24; font-size:14px; } .caret { color:#22d3ee; } .hint { color:#8ea0c9; font-size:14px; }
    button { margin-top:8px; background:none; color:#22d3ee; border:1px solid #22d3ee; border-radius:8px; padding:6px 12px; font:inherit; cursor:pointer; }
    :focus-visible { outline:2px solid #fff; outline-offset:2px; }
  `,
})
export class ChatMessageView {
  readonly message = input.required<Message>();
  readonly last = input(false);
  readonly retry = output<void>();
  protected readonly retryable = computed(() => canRetry(this.message()));
}
