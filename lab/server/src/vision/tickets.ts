import { randomUUID } from 'node:crypto';
import type { Who } from '../tools/who.js';
import { findError } from './error-codes.js';
import type { Draft } from './screen.js';

export interface Ticket { id: string; customerId: string; userId: string; code?: string; note: string; orderId?: string; category: Draft['category']; priority: Draft['priority']; changedByPerson: boolean }

/** Drafts wait here until the customer has looked at them. In memory: a real application saves them in its database. */
export class TicketDesk {
  private readonly drafts = new Map<string, { who: Who; draft: Draft; until: number }>();
  readonly tickets: Ticket[] = [];
  constructor(private readonly now: () => number = Date.now, private readonly minutes = 30) {}

  keep(who: Who, draft: Draft): string {
    for (const [id, d] of this.drafts) if (d.until < this.now()) this.drafts.delete(id);
    const id = randomUUID();
    this.drafts.set(id, { who, draft, until: this.now() + this.minutes * 60_000 });
    return id;
  }

  /** The person may correct the code. Everything that follows from the code is looked up again, and not taken from the browser. */
  send(who: Who, draftId: string, values: { code?: string; note: string }): Ticket | undefined {
    const d = this.drafts.get(draftId);
    if (!d || d.until < this.now() || d.who.userId !== who.userId || d.who.customerId !== who.customerId) return undefined;
    this.drafts.delete(draftId); // one draft becomes one ticket
    const known = values.code ? findError(values.code) : undefined;
    const ticket: Ticket = {
      id: `T-${this.tickets.length + 1}`, customerId: who.customerId, userId: who.userId, note: values.note, ...(values.code && { code: values.code }), ...(d.draft.orderId && { orderId: d.draft.orderId }),
      category: known?.category ?? 'bug', priority: known?.priority ?? 'medium', changedByPerson: values.code !== d.draft.code?.value,
    };
    this.tickets.push(ticket);
    return ticket;
  }
}
