import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet, isActive } from '@angular/router';
import { Auth } from './auth/auth';
import { Chat } from './chat/chat';
import { ScreenshotTicket } from './vision/screenshot-ticket';

/** What our own backend promises. It has already checked the model's answer, so the browser never parses model text. */
interface Triage {
  category: string; priority: string; summary: string; customerSentiment: string;
  refundRequested: boolean; needsHumanApproval: boolean; orderId: string | null;
}

@Component({
  selector: 'app-root',
  imports: [Chat, RouterLink, RouterOutlet, ScreenshotTicket],
  template: `
    <header><strong>Support Console</strong><span class="pill">AI via backend only</span>
      <nav aria-label="Pages">
        <a routerLink="/">Desk</a>
        <a routerLink="/knowledge">Knowledge</a>
        @if (auth.permissions().has('refunds:approve')) { <a routerLink="/approvals">Refund requests</a> }
        @if (auth.me(); as me) { <span>{{ me.name }}</span> <button type="button" (click)="signOut()">Sign out</button> } @else { <a routerLink="/sign-in">Sign in</a> }
        <span role="alert">{{ signOutError() }}</span>
      </nav>
    </header>
    @if (desk()) {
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

      <section aria-labelledby="chat-title"><app-chat /></section>
      <section><app-screenshot-ticket /></section>
    </main>
    }
    <router-outlet />
  `,
  styles: `
    :host { display:block; font-family: Inter, system-ui, sans-serif; background:#0b1020; color:#e5ecff; min-height:100vh; }
    header { display:flex; gap:12px; align-items:center; padding:14px 24px; border-bottom:1px solid #1e2a4a; }
    .pill { font-size:12px; color:#22d3ee; border:1px solid #22d3ee55; border-radius:99px; padding:2px 10px; }
    nav { display:flex; gap:14px; align-items:center; margin-left:auto; } nav a { color:#22d3ee; } nav button { margin:0; }
    main { display:grid; grid-template-columns:1fr 1fr; gap:24px; padding:24px; }
    section { background:#111a33; border:1px solid #1e2a4a; border-radius:12px; padding:18px; }
    h2 { margin:0 0 12px; font-size:16px; color:#a78bfa; }
    textarea { width:100%; box-sizing:border-box; background:#0b1020; color:#e5ecff; border:1px solid #2a3a66; border-radius:8px; padding:10px; font:inherit; }
    button { margin-top:10px; background:#22d3ee; color:#06101f; border:0; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; }
    dl { display:grid; grid-template-columns:110px 1fr; gap:6px 12px; } dt { color:#8ea0c9; } dd { margin:0; }
    .hot { color:#ff5c7a; font-weight:700; }
    .gate { border:1px solid #dd0031; color:#ff8aa0; border-radius:8px; padding:8px 10px; }
  `,
})
export class App {
  protected readonly auth = inject(Auth);
  protected readonly desk = isActive('/', inject(Router), { paths: 'exact' });
  protected readonly signOutError = signal('');
  protected readonly ticket = signal('');
  protected readonly triaging = signal(false);
  protected readonly result = signal<Triage | null>(null);
  protected readonly triageError = signal('');

  constructor() { this.auth.load(); }

  protected async signOut() { this.signOutError.set(await this.auth.signOut()); }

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
}
