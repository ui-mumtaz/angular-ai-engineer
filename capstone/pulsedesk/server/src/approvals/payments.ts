import type { Pool } from 'pg';

/** What we need from a payment provider. The key makes a repeated call harmless: the same key pays once, and the second answer is the first one. */
export interface Payments { refund(r: { key: string; orderId: string; amountCents: number }): Promise<{ ref: string }> }

/** A demo: it writes a row into our own database. No money moves in this course. */
export class DemoPayments implements Payments {
  constructor(private readonly pool: Pool) {}
  async refund({ key, orderId, amountCents }: Parameters<Payments['refund']>[0]) {
    await this.pool.query('insert into demo_payments (key, order_id, amount_cents) values ($1, $2, $3) on conflict (key) do nothing', [key, orderId, amountCents]);
    const { rows: [p] } = await this.pool.query<{ ref: string; order_id: string; amount_cents: number }>('select ref, order_id, amount_cents from demo_payments where key = $1', [key]);
    if (p!.order_id !== orderId || p!.amount_cents !== amountCents) throw new Error('the same key with a different refund');
    return { ref: p!.ref };
  }
}
