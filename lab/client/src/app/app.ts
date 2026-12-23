import { Component, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { ChatMessage, ChatStreamService } from './chat-stream.service';

/** What our own backend promises. It has already checked the model's answer, so the browser never parses model text. */
interface Triage {
  category: string; priority: string; summary: string; customerSentiment: string;
  refundRequested: boolean; needsHumanApproval: boolean; orderId: string | null;
}

@Component({
  selector: 'app-root',
  template: `
    <header><strong>Support Console</strong><span class="pill">AI via backend only</span></header>
    <main>
      <section aria-labelledby="t">
        <h2 id="t">Ticket triage</h2>
        <textarea [value]="ticket()" (input)="ticket.set($any($event.target).value)" rows="5" aria-label="Ticket text"></textarea>
        <button (click)="triage()" [disabled]="triaging()">{{ triaging() ? 'Triaging…' : 'Triage ticket' }}</button>
        @if (result(); as r) {
          <dl>
            <dt>Category</dt><dd>{{ r.category }}</dd>
            <dt>Priority</dt><dd [class.hot]="r.priority === 'high' || r.priority === 'urgent'">{{ r.priority }}</dd>
            <dt>Sentiment</dt><dd>{{ r.customerSentiment }}</dd>
            <dt>Summary</dt><dd>{{ r.summary }}</dd>
            <dt>Order</dt><dd>{{ r.orderId ?? 'not given' }}</dd>
            <dt>Refund</dt><dd>{{ r.refundRequested ? 'requested' : 'no' }}</dd>
          </dl>
          @if (r.needsHumanApproval) { <p class="gate">Needs human approval before any refund</p> }
        }
        @if (triageError()) { <p role="alert">{{ triageError() }}</p> }
      </section>

      <section aria-labelledby="c">
        <h2 id="c">Assistant (streaming)</h2>
        <div class="log" aria-live="polite">
          @for (m of messages(); track $index) { <p [class]="m.role"><b>{{ m.role }}:</b> {{ m.content }}</p> }
          @if (streaming()) { <p class="assistant"><b>assistant:</b> {{ draft() }}<span class="caret">▍</span></p> }
        </div>
        <form (submit)="$event.preventDefault(); send()">
          <input [value]="question()" (input)="question.set($any($event.target).value)" aria-label="Question" />
          @if (streaming()) { <button type="button" (click)="stop()">Stop</button> }
          @else { <button type="submit">Send</button> }
        </form>
        @if (meta()) { <small>{{ meta() }}</small> }
      </section>
    </main>
  `,
  styles: `
    :host { display:block; font-family: Inter, system-ui, sans-serif; background:#0b1020; color:#e5ecff; min-height:100vh; }
    header { display:flex; gap:12px; align-items:center; padding:14px 24px; border-bottom:1px solid #1e2a4a; }
    .pill { font-size:12px; color:#22d3ee; border:1px solid #22d3ee55; border-radius:99px; padding:2px 10px; }
    main { display:grid; grid-template-columns:1fr 1fr; gap:24px; padding:24px; }
    section { background:#111a33; border:1px solid #1e2a4a; border-radius:12px; padding:18px; }
    h2 { margin:0 0 12px; font-size:16px; color:#a78bfa; }
    textarea, input { width:100%; box-sizing:border-box; background:#0b1020; color:#e5ecff; border:1px solid #2a3a66; border-radius:8px; padding:10px; font:inherit; }
    button { margin-top:10px; background:#22d3ee; color:#06101f; border:0; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; }
    form { display:flex; gap:8px; align-items:center; } form button { margin-top:0; }
    dl { display:grid; grid-template-columns:110px 1fr; gap:6px 12px; } dt { color:#8ea0c9; } dd { margin:0; }
    .hot { color:#ff5c7a; font-weight:700; }
    .gate { border:1px solid #dd0031; color:#ff8aa0; border-radius:8px; padding:8px 10px; }
    .log { min-height:220px; max-height:360px; overflow:auto; } .user b { color:#22d3ee; } .assistant b { color:#a78bfa; }
    .caret { color:#22d3ee; } small { color:#8ea0c9; }
  `,
})
export class App {
  private readonly chat = inject(ChatStreamService);
  protected readonly ticket = signal('');
  protected readonly triaging = signal(false);
  protected readonly result = signal<Triage | null>(null);
  protected readonly triageError = signal('');

  protected readonly question = signal('');
  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly draft = signal('');
  protected readonly streaming = signal(false);
  protected readonly meta = signal('');
  private sub?: Subscription;

  async triage() {
    this.triaging.set(true); this.triageError.set(''); this.result.set(null);
    try {
      const res = await fetch('/api/triage', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: this.ticket() }) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message);
      this.result.set(body);
    } catch (e) { this.triageError.set((e as Error).message); }
    finally { this.triaging.set(false); }
  }

  send() {
    const q = this.question().trim();
    if (!q || this.streaming()) return;
    const history = [...this.messages(), { role: 'user' as const, content: q }];
    this.messages.set(history); this.question.set(''); this.draft.set(''); this.meta.set(''); this.streaming.set(true);
    this.sub = this.chat.stream(history).subscribe({
      next: (e) => {
        if (e.type === 'delta') this.draft.update((d) => d + e.text);
        else if (e.type === 'done') this.meta.set((e.finish === 'length' ? 'Cut off: the answer hit its length limit. ' : e.finish === 'blocked' ? 'The provider blocked this answer. ' : e.finish === 'unknown' ? 'The answer may be incomplete. ' : '') + `${e.provider} · ${e.model} · ${e.usage?.inputTokens ?? '-'} in / ${e.usage?.outputTokens ?? '-'} out tokens`);
        else this.meta.set(e.message);
      },
      error: () => this.finish('Connection lost. Please retry.'),
      complete: () => this.finish(),
    });
  }

  stop() { this.sub?.unsubscribe(); this.finish('Stopped. The server aborted the model call.'); }

  private finish(note?: string) {
    if (this.draft()) this.messages.update((m) => [...m, { role: 'assistant', content: this.draft() }]);
    this.draft.set(''); this.streaming.set(false);
    if (note) this.meta.set(note);
  }
}
