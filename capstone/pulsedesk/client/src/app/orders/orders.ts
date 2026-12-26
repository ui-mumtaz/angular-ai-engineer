import { Component, inject, resource, signal } from '@angular/core';
import { Api } from '../api';
import { Auth } from '../auth/auth';

interface Order { id: string; item: string; status: string; total: string; date: string }

@Component({
  selector: 'app-orders',
  host: { class: 'page' },
  template: `
    <h1>Orders</h1>
    @if (orders.error(); as e) { <p role="alert">{{ e.message }}</p> }
    @if (orders.hasValue()) {
      @for (o of orders.value(); track o.id) {
        <article class="card" [attr.aria-label]="o.id">
          <div class="row between"><h2>{{ o.id }} · {{ o.item }}</h2><span class="tag">{{ o.status }}</span></div>
          <div class="row"><span>{{ o.total }}</span><small>{{ o.date }}</small>
            @if (auth.permissions().has('refunds:request') && o.status !== 'refunded') { <button type="button" class="quiet" [attr.aria-expanded]="asking() === o.id" (click)="asking.set(o.id)">Ask for a refund</button> }</div>
          @if (asking() === o.id) {
            <form (submit)="$event.preventDefault(); ask(o.id, reason.value)"><label [attr.for]="'why-' + o.id">Why? A person will read this and decide.</label><input #reason [id]="'why-' + o.id" maxlength="500" /><button type="submit">Send the request</button></form>
          }
        </article>
      } @empty { <p class="soft">You have no orders.</p> }
    }
    <p role="status">{{ note() }}</p>
  `,
  styles: `form { margin-top:12px; } form button { margin-top:8px; }`,
})
export class Orders {
  private readonly api = inject(Api);
  protected readonly auth = inject(Auth);
  protected readonly orders = resource({ loader: () => this.api.get<Order[]>('/orders') });
  protected readonly asking = signal('');
  protected readonly note = signal('');
  protected async ask(orderId: string, reason: string) {
    if (!reason.trim()) { this.note.set('Please write a reason.'); return; }
    try { const r = await this.api.post<{ already?: true }>('/refund-requests', { orderId, reason: reason.trim(), requestId: crypto.randomUUID() }); this.asking.set(''); this.note.set(r.already ? 'There was already a request for this order.' : 'Your request is waiting for a person.'); }
    catch (e) { this.note.set((e as Error).message); }
  }
}
