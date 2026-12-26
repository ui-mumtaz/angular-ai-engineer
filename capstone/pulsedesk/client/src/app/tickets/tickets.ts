import { DatePipe } from '@angular/common';
import { Component, inject, resource, signal } from '@angular/core';
import { Api } from '../api';
import { Replies } from './replies';

interface Ticket { id: string; text: string; source: 'form' | 'assistant'; status: 'open' | 'answered' | 'closed'; at: string }

@Component({
  selector: 'app-tickets',
  imports: [DatePipe, Replies],
  host: { class: 'page' },
  template: `
    <h1>Tickets</h1>
    <form class="card" (submit)="$event.preventDefault(); create()">
      <label for="new">Write to our team</label>
      <textarea id="new" rows="3" maxlength="4000" [value]="text()" (input)="text.set($any($event.target).value)"></textarea>
      <div class="row"><button type="submit" [attr.aria-disabled]="busy() || !text().trim()">Open a ticket</button><span role="status">{{ note() }}</span></div>
    </form>
    @if (tickets.error(); as e) { <p role="alert">{{ e.message }}</p> }
    @if (tickets.hasValue()) {
      @for (t of tickets.value(); track t.id) {
        <article class="card" [attr.aria-label]="'Ticket T-' + t.id">
          <div class="row between"><h2>T-{{ t.id }}</h2><span class="tag" [class.good]="t.status === 'answered'" [class.warn]="t.status === 'open'">{{ words[t.status] }}</span></div>
          <p class="text">{{ t.text }}</p>
          <div class="row"><small>{{ t.at | date: 'medium' }}{{ t.source === 'assistant' ? ', written by the assistant' : '' }}</small>
            <button type="button" class="quiet" [attr.aria-expanded]="opened() === t.id" (click)="opened.set(opened() === t.id ? '' : t.id)">Answers</button></div>
          @if (opened() === t.id) { <app-replies [ticket]="t.id" (sent)="tickets.reload()" /> }
        </article>
      } @empty { <p class="soft">You have no tickets.</p> }
    }
  `,
  styles: `textarea { margin-bottom:8px; }`,
})
export class TicketsPage {
  private readonly api = inject(Api);
  protected readonly words = { open: 'Open', answered: 'Answered', closed: 'Closed' };
  protected readonly tickets = resource({ loader: () => this.api.get<Ticket[]>('/tickets') });
  protected readonly opened = signal('');
  protected readonly text = signal('');
  protected readonly note = signal('');
  protected readonly busy = signal(false);
  private requestId = crypto.randomUUID();

  protected async create() {
    if (this.busy() || !this.text().trim()) return;
    this.busy.set(true); this.note.set('');
    try {
      const { id } = await this.api.post<{ id: string }>('/tickets', { text: this.text().trim(), requestId: this.requestId });
      this.text.set(''); this.requestId = crypto.randomUUID(); this.note.set(`${id} is open.`); this.tickets.reload();
    } catch (e) { this.note.set((e as Error).message); } finally { this.busy.set(false); }
  }
}
