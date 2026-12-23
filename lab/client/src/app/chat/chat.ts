import { Component, ElementRef, afterRenderEffect, inject, signal, viewChild } from '@angular/core';
import { ChatMessageView } from './chat-message';
import { ChatStore } from './chat.store';

@Component({
  selector: 'app-chat',
  imports: [ChatMessageView],
  providers: [ChatStore],
  template: `
    <h2 id="chat-title">Assistant</h2>
    <div #log class="log" role="region" aria-label="Conversation" tabindex="0" (scroll)="onScroll()">
      @for (m of store.messages(); track m.id) { <app-chat-message [message]="m" /> }
      @empty { <p class="hint">Ask a question about your account.</p> }
    </div>
    <p class="sr-only" role="status">{{ store.announcement() }}</p>

    <form (submit)="$event.preventDefault(); send()">
      <label for="question">Your question</label>
      <textarea id="question" rows="2" aria-describedby="keys" [value]="draft()" (input)="draft.set($any($event.target).value)"
        (keydown.enter)="onEnter($event)" (keydown.escape)="store.stop()"></textarea>
      <div class="row">
        <button type="submit" [attr.aria-disabled]="store.busy() || !draft().trim()">Send</button>
        <button type="button" class="stop" [attr.aria-disabled]="!store.busy()" (click)="store.stop()">Stop</button>
        <small id="keys">Enter sends, Shift+Enter makes a new line, Escape stops.</small>
      </div>
    </form>
  `,
  styles: `
    h2 { margin:0 0 12px; font-size:16px; color:#a78bfa; }
    .log { height:320px; overflow:auto; margin-bottom:12px; }
    .hint, small { color:#8ea0c9; }
    label { display:block; margin-bottom:6px; font-size:14px; }
    textarea { width:100%; box-sizing:border-box; background:#0b1020; color:#e5ecff; border:1px solid #6b7fb5; border-radius:8px; padding:10px; font:inherit; }
    .row { display:flex; gap:8px; align-items:center; margin-top:8px; }
    button { background:#22d3ee; color:#06101f; border:0; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; }
    .stop { background:#fbbf24; } button[aria-disabled=true] { opacity:.45; cursor:default; }
    :focus-visible { outline:2px solid #fff; outline-offset:2px; }
    .sr-only { position:absolute; width:1px; height:1px; margin:-1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
  `,
})
export class Chat {
  protected readonly store = inject(ChatStore);
  protected readonly draft = signal('');
  private readonly log = viewChild.required<ElementRef<HTMLElement>>('log');
  private follow = true;

  constructor() {
    afterRenderEffect(() => {
      this.store.messages();
      const el = this.log().nativeElement;
      if (this.follow) el.scrollTop = el.scrollHeight;
    });
  }

  protected send() {
    const text = this.draft().trim();
    if (!text || this.store.busy()) return; // the draft stays in the box
    this.follow = true;
    this.draft.set('');
    this.store.send(text);
  }

  /** While a Hindi or Japanese keyboard is still composing a word, Enter belongs to the keyboard. */
  protected onEnter(event: Event) {
    if ((event as KeyboardEvent).isComposing) return;
    event.preventDefault();
    this.send();
  }

  /** The reader scrolled up: don't pull them down again. */
  protected onScroll() {
    const el = this.log().nativeElement;
    this.follow = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  }
}
