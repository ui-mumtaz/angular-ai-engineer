import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ApprovalApi, ApprovalView, HistoryLine } from './approval-api';

const usd = (cents: number) => `${(cents / 100).toFixed(2)} USD`;

@Component({
  selector: 'app-approvals',
  imports: [DatePipe],
  template: `
    <div class="top"><h1>Refund requests</h1><button type="button" class="quiet" (click)="load()">Refresh</button></div>
    <p role="status">{{ message() }}</p>
    @for (a of all(); track a.id) {
      <article [attr.aria-label]="a.orderId">
        <h2>{{ a.orderId }} · {{ usd(a.amountCents) }} <span class="state" [class]="a.status">{{ words[a.status] }}</span></h2>
        <dl>
          <dt>Customer</dt><dd>{{ a.customer }}</dd>
          <dt>Order</dt><dd>{{ a.item }}, {{ a.orderedDaysAgo }} days ago @if (a.orderedDaysAgo > a.limitDays) { <strong class="late">Limit is {{ a.limitDays }} days</strong> }</dd>
          <dt>Asked by</dt><dd>{{ a.requestedBy }}, {{ a.requestedAt | date: 'medium' }}</dd>
          @if (a.decidedBy) { <dt>Decided by</dt><dd>{{ a.decidedBy }} {{ a.note ? '(' + a.note + ')' : '' }}</dd> }
          @if (a.refundRef) { <dt>Refund</dt><dd>{{ a.refundRef }}</dd> }
        </dl>
        <figure><figcaption>Written by the customer or the assistant. Not checked.</figcaption><blockquote>{{ a.reason }}</blockquote></figure>
        @if (a.status === 'waiting') {
          <label [attr.for]="'note-' + a.id">Note (needed for a "no")</label>
          <input #note [id]="'note-' + a.id" maxlength="500" />
          <div class="row">
            <button type="button" [attr.aria-disabled]="busy()" (click)="decide(a, 'approve', note.value)">Refund {{ usd(a.amountCents) }}</button>
            <button type="button" class="no" [attr.aria-disabled]="busy()" (click)="decide(a, 'reject', note.value)">Reject</button>
          </div>
        }
        <button type="button" class="quiet" [attr.aria-expanded]="opened() === a.id" (click)="toggle(a.id)">History</button>
        @if (opened() === a.id) {
          <ol>@for (e of history(); track $index) { <li><time>{{ e.at | date: 'medium' }}</time> {{ e.actor }}: {{ e.event }}</li> }</ol>
        }
      </article>
    } @empty { <p>Nothing is waiting.</p> }
  `,
  styles: `
    :host { display:block; max-width:760px; margin:24px auto; padding:0 24px; } h1 { font-size:20px; } h2 { font-size:16px; margin:0 0 12px; }
    .top, .row { display:flex; gap:12px; align-items:center; justify-content:space-between; } .row { justify-content:flex-start; margin:12px 0; }
    article { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:18px; margin-bottom:16px; }
    dl { display:grid; grid-template-columns:110px 1fr; gap:6px 12px; } dt { color:var(--soft); } dd { margin:0; }
    figure { margin:12px 0; border-left:3px solid var(--warn); padding-left:12px; } figcaption { color:var(--warn); font-size:13px; } blockquote { margin:6px 0 0; white-space:pre-wrap; }
    .state { font-size:12px; border:1px solid currentColor; border-radius:99px; padding:2px 10px; margin-left:8px; } .waiting { color:var(--warn); } .done { color:var(--good); } .approved { color:var(--main); } .rejected, .expired { color:var(--soft); } .late { color:var(--bad); }
    input { width:100%; box-sizing:border-box; background:var(--bg); color:var(--text); border:1px solid var(--field); border-radius:8px; padding:10px; font:inherit; margin-top:6px; }
    button { background:var(--main); color:#06101f; border:0; border-radius:8px; padding:8px 14px; font-weight:600; cursor:pointer; } .no { background:var(--warn); } .quiet { background:none; color:var(--violet); border:1px solid var(--violet); } button[aria-disabled=true] { opacity:.45; }
    :focus-visible { outline:2px solid #fff; outline-offset:2px; }
  `,
})
export class ApprovalsPage {
  private readonly api = inject(ApprovalApi);
  protected readonly usd = usd;
  protected readonly words = { waiting: 'Waiting', approved: 'Approved, refund is running', done: 'Refunded', rejected: 'Rejected', expired: 'Expired' };
  protected readonly all = signal<ApprovalView[]>([]);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly opened = signal('');
  protected readonly history = signal<HistoryLine[]>([]);

  constructor() { this.load(); }

  protected async load() {
    const r = await this.api.list();
    if (typeof r === 'string') this.message.set(r); else this.all.set(r);
  }

  /** The screen never says "refunded" on its own. It asks the server again, also after an error: somebody else may have decided. */
  protected async decide(a: ApprovalView, decision: 'approve' | 'reject', note: string) {
    if (this.busy()) return;
    if (decision === 'reject' && !note.trim()) { this.message.set('Please write a reason for the "no".'); return; }
    this.busy.set(true);
    this.message.set(await this.api.decide(a, decision, note));
    await this.load();
    if (this.opened() === a.id) this.history.set(await this.api.history(a.id));
    this.busy.set(false);
  }

  protected async toggle(id: string) {
    if (this.opened() === id) { this.opened.set(''); return; }
    this.history.set(await this.api.history(id));
    this.opened.set(id);
  }
}
