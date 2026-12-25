import { Component, ElementRef, afterRenderEffect, computed, inject, signal, viewChild } from '@angular/core';
import { ChatMessageView } from './chat-message';
import { VoiceButton } from '../voice/voice-button';
import { ChatStore } from './chat.store';

@Component({
  selector: 'app-chat',
  imports: [ChatMessageView, VoiceButton],
  providers: [ChatStore],
  template: `
    <div class="row top"><h2 id="chat-title">Assistant</h2><button type="button" class="new" (click)="clear()">New chat</button></div>
    <div #log class="log" role="region" aria-label="Conversation" tabindex="0" (scroll)="onScroll()">
      @for (m of store.messages(); track m.id) { <app-chat-message [message]="m" [last]="$last" (retry)="retry()" /> }
      @empty { <p class="hint">Ask a question about your account.</p> }
    </div>
    <p class="sr-only" role="status">{{ store.announcement() }}</p>

    <form (submit)="$event.preventDefault(); send()">
      <label for="question">Your question</label>
      <textarea #box id="question" rows="2" aria-describedby="keys too-long" [value]="draft()" (input)="draft.set($any($event.target).value)"
        (keydown.enter)="onEnter($event)" (keydown.escape)="store.stop()"></textarea>
      <p id="too-long" class="warn">@if (tooLong()) { {{ draft().trim().length }} characters. Please keep a question under {{ max }}. }</p>
      <div class="row">
        <button type="submit" [attr.aria-disabled]="store.busy() || !draft().trim() || tooLong()">Send</button>
        <button type="button" class="stop" [attr.aria-disabled]="!store.busy()" (click)="store.stop()">Stop</button>
        <app-voice-button (text)="heard($event)" />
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
    .top { margin:0 0 12px; justify-content:space-between; } .top h2 { margin:0; } .new { background:none; color:#a78bfa; border:1px solid #a78bfa; }
    .warn { color:#fbbf24; margin:4px 0 0; font-size:14px; } .stop { background:#fbbf24; } button[aria-disabled=true] { opacity:.45; cursor:default; }
    :focus-visible { outline:2px solid #fff; outline-offset:2px; }
    .sr-only { position:absolute; width:1px; height:1px; margin:-1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
  `,
})
export class Chat {
  protected readonly store = inject(ChatStore);
  protected readonly draft = signal('');
  protected readonly max = 4000; // the server's limit for one question
  protected readonly tooLong = computed(() => this.draft().trim().length > this.max);
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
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
    if (!text || this.tooLong() || this.store.busy()) return; // the draft stays in the box
    this.follow = true;
    this.draft.set('');
    this.store.send(text);
  }

  /** Spoken words land in the box, after what is already there. The customer reads them, and then decides. */
  protected heard(text: string) {
    this.draft.update((d) => (d.trim() ? `${d.trim()} ${text}` : text));
    this.box().nativeElement.focus();
  }

  /** The button disappears after the click, so we move the focus before it can get lost. */
  protected retry() {
    this.follow = true;
    this.box().nativeElement.focus();
    this.store.retry();
  }

  protected clear() {
    this.store.clear();
    this.box().nativeElement.focus();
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
