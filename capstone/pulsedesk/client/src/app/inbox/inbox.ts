import { DatePipe } from '@angular/common';
import { Component, inject, resource, signal, viewChild } from '@angular/core';
import { Api } from '../api';
import { Replies } from '../tickets/replies';

interface Ticket { id: string; text: string; source: string; status: string; at: string; customer: string; askedBy: string; facts: Record<string, unknown>; category: string | null; priority: string | null; sentiment: string | null; summary: string | null; refundRequested: boolean | null }
interface Draft { found: boolean; text: string; sources: { title: string; section: string; quote: string }[] }

@Component({
  selector: 'app-inbox',
  imports: [DatePipe, Replies],
  host: { class: 'page' },
  template: `
    <div class="row between"><h1>Inbox</h1><button type="button" class="quiet" (click)="tickets.reload()">Refresh</button></div>
    @if (tickets.error(); as e) { <p role="alert">{{ e.message }}</p> }
    @if (tickets.hasValue()) {
      @for (t of tickets.value(); track t.id) {
        <article class="card" [attr.aria-label]="'Ticket T-' + t.id">
          <div class="row between"><h2>T-{{ t.id }} · {{ t.customer }} · {{ t.askedBy }}</h2>
            <span class="row">@if (t.priority) { <span class="tag" [class.bad]="t.priority === 'urgent' || t.priority === 'high'">{{ t.priority }}</span> } @else { <span class="tag">not sorted yet</span> }<span class="tag">{{ t.status }}</span></span></div>
          @if (t.summary) { <p class="soft">Suggested by the model: {{ t.category }}, {{ t.sentiment }}{{ t.refundRequested ? ', asks for a refund' : '' }}. {{ t.summary }}</p> }
          <p class="text">{{ t.text }}</p>
          <div class="row"><small>{{ t.at | date: 'medium' }}, from the {{ t.source }}</small>
            <button type="button" class="quiet" [attr.aria-expanded]="opened() === t.id" (click)="open(t.id)">Answer</button>
            @if (t.status !== 'closed') { <button type="button" class="quiet" (click)="close(t.id)">Close</button> }</div>
          @if (opened() === t.id) {
            <app-replies [ticket]="t.id" label="Your answer to the customer" (sent)="tickets.reload()">
              <button type="button" class="quiet" [attr.aria-disabled]="drafting()" (click)="suggest(t.id)">{{ drafting() ? 'Writing…' : 'Suggest an answer' }}</button>
            </app-replies>
            <p role="status">{{ note() }}</p>
            @if (draft()?.found) { <ul>@for (s of draft()!.sources; track $index) { <li><small>{{ s.title }}: {{ s.section }}</small> <q>{{ s.quote }}</q></li> }</ul> }
          }
        </article>
      } @empty { <p class="soft">Nothing is waiting.</p> }
    }
  `,
})
export class Inbox {
  private readonly api = inject(Api);
  protected readonly tickets = resource({ loader: () => this.api.get<Ticket[]>('/inbox') });
  protected readonly opened = signal('');
  protected readonly drafting = signal(false);
  protected readonly draft = signal<Draft | null>(null);
  protected readonly note = signal('');
  private readonly replies = viewChild(Replies);

  protected open(id: string) { this.opened.set(this.opened() === id ? '' : id); this.draft.set(null); this.note.set(''); }
  /** The suggestion lands in the box, and nothing else happens. A person reads it, changes it, and sends it. */
  protected async suggest(id: string) {
    if (this.drafting()) return;
    this.drafting.set(true); this.note.set('');
    try {
      const d = await this.api.post<Draft>(`/tickets/${id}/draft`), box = this.replies();
      if (this.opened() !== id || !box) return;
      this.draft.set(d);
      if (!d.found) { this.note.set('Our help pages have no answer for this. Please write it yourself.'); return; }
      if (box.text().trim()) this.note.set('You have already written something, so the suggestion is only below.'); // never over the words of a person
      else { box.text.set(d.text); box.usedDraft.set(true); this.note.set('This is only a suggestion. Please check it before you send it.'); }
    } catch (e) { this.note.set((e as Error).message); } finally { this.drafting.set(false); }
  }
  protected async close(id: string) { try { await this.api.post(`/tickets/${id}/close`); this.tickets.reload(); } catch (e) { this.note.set((e as Error).message); } }
}
