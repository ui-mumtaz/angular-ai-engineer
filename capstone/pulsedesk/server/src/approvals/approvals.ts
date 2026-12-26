import type { Pool, PoolClient } from 'pg';
import { asCustomer } from '../auth/tenant.js';
import { inTransaction } from '../db/db.js';
import type { Who } from '../tools/who.js';
import type { Payments } from './payments.js';

export type Status = 'waiting' | 'approved' | 'done' | 'rejected' | 'expired';
/** What the person sees before the decision. Only `reason` comes from the customer or the model; everything else is from our own tables. */
export interface ApprovalView {
  id: string; status: Status; customer: string; orderId: string; item: string; amountCents: number;
  orderedDaysAgo: number; limitDays: number; reason: string; requestedBy: string; requestedAt: string;
  decidedBy: string | null; note: string | null; refundRef: string | null;
}
export interface HistoryLine { at: string; actor: string; event: string; detail: Record<string, unknown> }
export type Requested = { id: string; status: Status; already?: true } | { error: 'order_not_found' | 'already_refunded' };
export type Decided = { status: Status } | { error: 'not_found' | 'own_request' | 'changed' | 'expired' | 'already_decided'; status?: Status; by?: string };

const event = (c: PoolClient, a: { id: string; customer_id: string }, actor: string, name: string, detail: object = {}) =>
  c.query('insert into approval_events (approval_id, customer_id, actor, event, detail) values ($1, $2, $3, $4, $5)', [a.id, a.customer_id, actor, name, detail]);

/** Request → a person decides → one refund. Each step is saved before the next one starts, so a crash loses nothing. */
export class Approvals {
  constructor(private readonly pool: Pool, private readonly payments: Payments, private readonly log: (line: string) => void = console.log) {}

  private asStaff<T>(work: (c: PoolClient) => Promise<T>) { return inTransaction(this.pool, async (c) => { await c.query('set local role pulsedesk_staff'); return work(c); }); }

  /** Runs with the rights of the customer. The amount is copied from the order. Asking twice gives the same request. */
  async request(who: Who, r: { orderId: string; reason: string; requestId: string }): Promise<Requested> {
    if (!who.can.has('refunds:request')) throw new Error('forbidden');
    await this.expireOld();
    return asCustomer(this.pool, who, async (c) => {
      const order = (await c.query<{ status: string; total_cents: number }>('select status, total_cents from orders where id = $1 and customer_id = $2', [r.orderId, who.customerId])).rows[0];
      if (!order) return { error: 'order_not_found' };
      if (order.status === 'refunded') return { error: 'already_refunded' };
      const made = (await c.query<{ id: string; customer_id: string }>(
        `insert into approvals (customer_id, order_id, amount_cents, reason, requested_by, request_id) values ($1, $2, $3, $4, $5, $6)
         on conflict (order_id) where status in ('waiting', 'approved', 'done') do nothing returning id, customer_id`,
        [who.customerId, r.orderId, order.total_cents, r.reason, who.userId, r.requestId])).rows[0];
      if (!made) return { ...(await c.query<{ id: string; status: Status }>("select id, status from approvals where order_id = $1 and status in ('waiting', 'approved', 'done')", [r.orderId])).rows[0]!, already: true };
      await event(c, made, who.userId, 'requested', { amount_cents: order.total_cents, request_id: r.requestId });
      return { id: made.id, status: 'waiting' };
    });
  }

  async list(who: Who): Promise<ApprovalView[]> {
    this.mustApprove(who);
    await this.expireOld();
    return this.asStaff(async (c) => (await c.query<ApprovalView>(
      `select a.id, a.status, k.name as customer, a.order_id as "orderId", o.item, a.amount_cents as "amountCents",
              current_date - o.ordered_on as "orderedDaysAgo", case when o.item like '%1 year%' then 30 else 14 end as "limitDays",
              a.reason, a.requested_by as "requestedBy", a.requested_at as "requestedAt", a.decided_by as "decidedBy", a.note, a.refund_ref as "refundRef"
         from approvals a join orders o on o.id = a.order_id join customers k on k.id = a.customer_id
        order by (a.status = 'waiting') desc, a.requested_at desc limit 50`)).rows);
  }

  async history(who: Who, id: string): Promise<HistoryLine[]> {
    this.mustApprove(who);
    return this.asStaff(async (c) => (await c.query<HistoryLine>('select at, actor, event, detail from approval_events where approval_id = $1 order by id', [id])).rows);
  }

  /** `amountCents` is what the person saw on the screen. The update has all conditions in it, so of two people at the same moment, one wins. */
  async decide(who: Who, id: string, d: { decision: 'approve' | 'reject'; amountCents: number; note: string }): Promise<Decided> {
    this.mustApprove(who);
    await this.expireOld();
    const status = d.decision === 'approve' ? 'approved' : 'rejected';
    const result = await this.asStaff(async (c): Promise<Decided> => {
      const done = (await c.query<{ id: string; customer_id: string }>(
        `update approvals set status = $2, decided_by = $3, decided_at = now(), note = $4
          where id = $1 and status = 'waiting' and expires_at > now() and amount_cents = $5 and requested_by <> $3 returning id, customer_id`,
        [id, status, who.userId, d.note || null, d.amountCents])).rows[0];
      if (done) { await event(c, done, who.userId, status, { amount_cents: d.amountCents }); return { status }; }
      const a = (await c.query('select status, decided_by, requested_by, amount_cents from approvals where id = $1', [id])).rows[0];
      if (!a) return { error: 'not_found' };
      if (a.status === 'expired') return { error: 'expired' };
      if (a.status !== 'waiting') return { error: 'already_decided', status: a.status, by: a.decided_by };
      return { error: a.requested_by === who.userId ? 'own_request' : 'changed' };
    });
    // The decision is saved now. If we crash here, finishOpen() goes on later.
    return 'status' in result && result.status === 'approved' && !('error' in result) ? { status: await this.finish(id) } : result;
  }

  /** Can run again at any time, also twice at the same moment: the id of the approval is the key for the payment. */
  async finish(id: string): Promise<Status> {
    const a = (await this.pool.query<{ id: string; customer_id: string; status: Status; order_id: string; amount_cents: number }>('select id, customer_id, status, order_id, amount_cents from approvals where id = $1', [id])).rows[0];
    if (a?.status !== 'approved') return a?.status ?? 'waiting';
    let ref: string;
    try { ({ ref } = await this.payments.refund({ key: a.id, orderId: a.order_id, amountCents: a.amount_cents })); } // no transaction is open here
    catch (err) {
      this.log(`[approvals] ${a.id} refund failed, it stays approved: ${(err as Error).name}`);
      await this.asStaff((c) => event(c, a, 'system', 'refund_failed'));
      return 'approved';
    }
    await this.asStaff(async (c) => {
      const mine = await c.query("update approvals set status = 'done', refund_ref = $2 where id = $1 and status = 'approved'", [a.id, ref]);
      if (!mine.rowCount) return; // somebody else was faster, and got the same reference
      await c.query("update orders set status = 'refunded' where id = $1", [a.order_id]);
      await event(c, a, 'system', 'refunded', { ref, amount_cents: a.amount_cents });
    });
    return 'done';
  }

  /** At the start of the server, and every minute: whatever a person has approved, and a crash has interrupted. */
  async finishOpen(): Promise<number> {
    const { rows } = await this.pool.query<{ id: string }>("select id from approvals where status = 'approved' order by decided_at limit 20");
    let done = 0;
    for (const { id } of rows) if (await this.finish(id) === 'done') done++;
    return done;
  }

  private async expireOld() {
    await inTransaction(this.pool, async (c) => {
      const { rows } = await c.query<{ id: string; customer_id: string }>("update approvals set status = 'expired' where status = 'waiting' and expires_at <= now() returning id, customer_id");
      for (const a of rows) await event(c, a, 'system', 'expired');
    });
  }
  /** The route checks it, too. This is the last line before the data, and it doesn't trust the lines before it. */
  private mustApprove(who: Who) { if (!who.can.has('refunds:approve')) throw new Error('forbidden'); }
}
