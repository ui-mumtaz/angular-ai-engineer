import type { Pool, PoolClient } from 'pg';
import type { DeskAi } from '../ai/desk-ai.js';
import { toProviderError } from '../ai/provider-error.js';
import { asCustomer } from '../auth/tenant.js';
import { inTransaction } from '../db/db.js';
import { askKnowledge } from '../rag/ask.js';
import type { HybridIndex } from '../rag/hybrid.js';
import { logEvent } from '../telemetry/log.js';
import type { Permission, Who } from '../tools/who.js';
import { triageTicket } from '../triage/triage.service.js';

export type TicketStatus = 'open' | 'answered' | 'closed';
export interface NewTicket { source: 'form' | 'assistant'; text: string; requestId: string; facts?: Record<string, unknown> }
export interface Reply { id: string; author: string; fromTeam: boolean; text: string; at: string }
/** What a customer sees. The words of the model about this customer (angry, urgent) are not in here. */
export interface TicketView { id: string; text: string; source: string; status: TicketStatus; at: string }
export interface StaffTicket extends TicketView { customer: string; askedBy: string; facts: Record<string, unknown>; category: string | null; priority: string | null; sentiment: string | null; summary: string | null; refundRequested: boolean | null }
export interface Draft { found: boolean; text: string; sources: { title: string; section: string; quote: string }[] }

export const ticketNumber = (id: string | number) => `T-${id}`;

/** Problems for people. A model sorts them and suggests a text. It never answers a customer, and it never closes a ticket. */
export class Tickets {
  constructor(private readonly pool: Pool, private readonly ai: DeskAi, private readonly index: Pick<HybridIndex, 'for'>) {}

  private asStaff<T>(who: Who, work: (c: PoolClient) => Promise<T>, needs: Permission = 'tickets:answer') {
    if (!who.can.has(needs)) throw new Error('forbidden'); // the route checks it, too. This is the last line before the data
    return this.asTeam(work);
  }
  private asTeam<T>(work: (c: PoolClient) => Promise<T>) { return inTransaction(this.pool, async (c) => { await c.query('set local role pulsedesk_staff'); return work(c); }); }

  /** The ticket is saved first, without any model. If the provider is down, nobody loses a problem. */
  async create(who: Pick<Who, 'customerId' | 'userId'>, t: NewTicket): Promise<string> {
    const id = await asCustomer(this.pool, who, async (c) => {
      const made = await c.query<{ id: string }>('insert into tickets (customer_id, user_id, source, text, facts, request_id) values ($1, $2, $3, $4, $5, $6) on conflict (user_id, request_id) do nothing returning id', [who.customerId, who.userId, t.source, t.text, t.facts ?? {}, t.requestId]);
      return made.rows[0]?.id ?? (await c.query<{ id: string }>('select id from tickets where user_id = $1 and request_id = $2', [who.userId, t.requestId])).rows[0]!.id;
    });
    return ticketNumber(id);
  }

  mine(who: Who): Promise<TicketView[]> {
    return asCustomer(this.pool, who, async (c) => (await c.query<TicketView>("select id, text, source, status, created_at as at from tickets order by created_at desc limit 50")).rows);
  }
  /** undefined: not there, or not yours. */
  async replies(who: Who, id: string): Promise<Reply[] | undefined> {
    const sql = 'select r.id, r.from_team as "fromTeam", r.author, r.text, r.at from ticket_replies r where r.ticket_id = $1 order by r.id';
    const read = async (c: PoolClient) => ((await c.query('select id from tickets where id = $1', [id])).rowCount ? (await c.query<Reply>(sql, [id])).rows : undefined);
    return who.can.has('tickets:answer') ? this.asStaff(who, read) : asCustomer(this.pool, who, read);
  }

  inbox(who: Who): Promise<StaffTicket[]> {
    return this.asStaff(who, async (c) => (await c.query<StaffTicket>(
      `select t.id, t.text, t.source, t.status, t.created_at as at, k.name as customer, u.name as "askedBy", t.facts, t.category, t.priority, t.sentiment, t.summary, t.refund_requested as "refundRequested"
         from tickets t join customers k on k.id = t.customer_id join users u on u.id = t.user_id
        order by (t.status = 'open') desc, array_position(array['urgent', 'high', 'medium', 'low'], t.priority), t.created_at limit 100`)).rows);
  }

  /** The author and the side come from the session. A reply of the team marks the ticket as answered, a new word of the customer opens it again. */
  async reply(who: Who, id: string, r: { text: string; requestId: string; usedDraft?: boolean }): Promise<boolean> {
    const team = who.can.has('tickets:answer');
    const work = async (c: PoolClient) => {
      const t = (await c.query<{ customer_id: string }>('select customer_id from tickets where id = $1', [id])).rows[0];
      if (!t) return false;
      if (team) await c.query('insert into ticket_replies (ticket_id, customer_id, author, from_team, text, used_draft, request_id) values ($1, $2, $3, true, $4, $5, $6) on conflict do nothing', [id, t.customer_id, who.userId, r.text, !!r.usedDraft, r.requestId]);
      else await c.query('insert into ticket_replies (ticket_id, customer_id, author, from_team, text, request_id) values ($1, $2, $3, false, $4, $5) on conflict do nothing', [id, t.customer_id, who.userId, r.text, r.requestId]);
      return true;
    };
    const ok = await (team ? this.asStaff(who, work) : asCustomer(this.pool, who, work));
    // The customer has no right to change a status. Our server follows from the last word.
    if (ok) await this.asTeam((c) => c.query("update tickets set status = $2 where id = $1 and status <> 'closed'", [id, team ? 'answered' : 'open']));
    return ok;
  }
  close(who: Who, id: string) { return this.asStaff(who, async (c) => !!(await c.query("update tickets set status = 'closed' where id = $1", [id])).rowCount); }

  /**
   * A suggestion for a person. The search has the eyes of the customer, and not the eyes of our team:
   * what the customer may not read can't get into the draft, also if nobody notices it.
   */
  async draft(who: Who, id: string): Promise<Draft | undefined> {
    const t = await this.asStaff(who, async (c) => (await c.query<{ text: string; customer_id: string }>('select text, customer_id from tickets where id = $1', [id])).rows[0]);
    if (!t) return undefined;
    const a = await askKnowledge(this.ai.for(who, 'draft'), this.index.for({ userId: '', customerId: t.customer_id, can: new Set() }), t.text.slice(0, 1_000));
    return a.outcome === 'answered' ? { found: true, text: a.text, sources: a.citations.map(({ title, section, quote }) => ({ title, section, quote })) } : { found: false, text: '', sources: [] };
  }

  /** Called after every new ticket, and every minute for the ones that didn't work. Three tries, and then a person has to do it. */
  async triageOpen(limit = 5): Promise<number> {
    const { rows } = await this.pool.query<{ id: string; text: string; customer_id: string }>(
      `update tickets set triage_tries = triage_tries + 1 where id in (select id from tickets where triaged_at is null and triage_tries < 3 order by id limit $1 for update skip locked) returning id, text, customer_id`, [limit]);
    let done = 0;
    for (const t of rows) {
      try {
        const { data: x } = await triageTicket(this.ai.for({ customerId: t.customer_id }, 'triage'), t.text);
        await this.asTeam((c) => c.query('update tickets set category = $2, priority = $3, sentiment = $4, summary = $5, refund_requested = $6, triaged_at = now() where id = $1', [t.id, x.category, x.priority, x.customerSentiment, x.summary, x.refundRequested]));
        done++;
      } catch (err) { logEvent('warn', 'triage_failed', { error: toProviderError(err, this.ai.name).kind }); }
    }
    return done;
  }
}
