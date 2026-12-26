import { Component, ElementRef, afterRenderEffect, inject, signal, viewChild } from '@angular/core';
import { AskStore } from './ask.store';

/** Models like to write **bold**, also when we ask for simple text. We show text and never HTML, so we only take the stars away. */
export const plain = (text: string) => text.replace(/\*\*(\S(?:.*?\S)?)\*\*/g, '$1');

@Component({
  selector: 'app-ask',
  providers: [AskStore],
  template: `
    <aside aria-label="Your conversations">
      <button type="button" (click)="fresh()">New conversation</button>
      <ul class="list">
        @for (c of store.conversations(); track c.id) {
          <li class="row"><button type="button" class="link" [attr.aria-current]="store.current() === c.id" (click)="store.show(c.id)">{{ c.title }}</button>
            <button type="button" class="link" [attr.aria-label]="'Delete ' + c.title" (click)="store.remove(c.id)">×</button></li>
        }
      </ul>
    </aside>
    <section aria-labelledby="ask-title">
      <h1 id="ask-title">Assistant</h1>
      <div #log class="log" role="region" aria-label="Conversation" tabindex="0">
        @for (m of store.messages(); track m.id) {
          <article [class]="m.role">
            <h2>{{ m.role === 'user' ? 'You' : 'Assistant' }}</h2>
            <p class="text">{{ m.role === 'assistant' ? plain(m.text) : m.text }}</p>
            @if (m.detail.status) { <p class="status">{{ m.detail.status }}</p> }
            @if (m.detail.linksRemoved) { <p class="soft">We have removed {{ m.detail.linksRemoved }} link(s) to pages that we don't know.</p> }
            @if (m.detail.pages?.length) {
              <p class="soft">Pages that the assistant has read: @for (p of m.detail.pages; track $index) { <span class="tag">{{ p.title }}: {{ p.section }}{{ p.own ? ' (your document)' : '' }}</span> }</p>
            }
            @if (m.role === 'assistant') {
              <div class="row"><small>Did this help?</small>
                <button type="button" class="quiet small" [attr.aria-pressed]="m.helpful === true" (click)="store.helpful(m, true)">Yes</button>
                <button type="button" class="quiet small" [attr.aria-pressed]="m.helpful === false" (click)="store.helpful(m, false)">No</button></div>
            }
          </article>
        } @empty { <p class="soft">Ask about our product or about your orders. The assistant reads our help pages, and a person decides about money.</p> }
        @if (store.busy()) { <p class="step">{{ store.step() }}…</p> }
        @if (store.problem()) { <p role="alert">{{ store.problem() }}</p> @if (store.open()) { <button type="button" (click)="store.send()">Try again</button> } }
      </div>
      <p class="sr-only" role="status">{{ store.announcement() }}</p>
      <form (submit)="$event.preventDefault(); send()">
        <label for="question">Your question</label>
        <textarea #box id="question" rows="2" maxlength="4000" [value]="draft()" (input)="draft.set($any($event.target).value)" (keydown.enter)="onEnter($event)"></textarea>
        <div class="row"><button type="submit" [attr.aria-disabled]="store.busy() || !!store.open() || !draft().trim()">Send</button><small>Enter sends, Shift+Enter makes a new line.</small></div>
      </form>
    </section>
  `,
  styles: `
    :host { display:grid; grid-template-columns:240px minmax(0, 1fr); gap:24px; max-width:1100px; margin:24px auto; padding:0 20px; }
    @media (max-width:760px) { :host { grid-template-columns:minmax(0, 1fr); } }
    aside .list { margin-top:12px; } aside li { justify-content:space-between; flex-wrap:nowrap; }
    .link { background:none; color:var(--soft); font-weight:400; padding:6px 4px; text-align:left; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .link[aria-current=true] { color:var(--text); }
    .log { min-height:300px; max-height:60vh; overflow:auto; margin-bottom:14px; }
    article { border:1px solid var(--line); border-radius:12px; padding:12px 16px; margin-bottom:12px; } .assistant { background:var(--card); } h2 { font-size:13px; color:var(--violet); margin:0 0 4px; }
    .status { color:var(--good); } .step { color:var(--warn); } .small { padding:2px 10px; font-size:14px; } [aria-pressed=true] { background:var(--main); color:#06101f; } .tag { margin-right:4px; }
    textarea { margin-bottom:8px; }
  `,
})
export class Ask {
  protected readonly plain = plain;
  protected readonly store = inject(AskStore);
  protected readonly draft = signal('');
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly log = viewChild.required<ElementRef<HTMLElement>>('log');

  constructor() {
    this.store.load();
    afterRenderEffect(() => { this.store.messages(); this.store.step(); const el = this.log().nativeElement; el.scrollTop = el.scrollHeight; });
  }
  protected send() {
    const text = this.draft().trim();
    if (!text || this.store.busy() || this.store.open()) return; // the draft stays in the box
    this.draft.set(''); this.store.ask(text);
  }
  protected fresh() { this.store.startNew(); this.box().nativeElement.focus(); }
  /** While a Hindi or Japanese keyboard is still composing a word, Enter belongs to the keyboard. */
  protected onEnter(e: Event) { const k = e as KeyboardEvent; if (k.isComposing || k.shiftKey) return; e.preventDefault(); this.send(); }
}
