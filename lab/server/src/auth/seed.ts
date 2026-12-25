import type pg from 'pg';
import { DEMO_CUSTOMERS, DEMO_ORDERS, DEMO_USERS } from '../../db/seed/demo-accounts.js';
import { inTransaction } from '../db/db.js';
import { hashPassword } from './password.js';

/** Can run again and again: orders stay as they are, permissions go back to the demo values. */
export async function seedDemo(pool: pg.Pool): Promise<void> {
  const users = await Promise.all(DEMO_USERS.map(async (u) => ({ ...u, hash: await hashPassword(u.password) }))); // slow on purpose, so before the transaction
  await inTransaction(pool, async (c) => {
    for (const x of DEMO_CUSTOMERS) await c.query('insert into customers (id, name) values ($1, $2) on conflict do nothing', [x.id, x.name]);
    for (const u of users) await c.query('insert into users (id, customer_id, email, name, password_hash, can) values ($1, $2, $3, $4, $5, $6) on conflict (id) do update set can = excluded.can', [u.id, u.customerId, u.email, u.name, u.hash, u.can]);
    for (const o of DEMO_ORDERS) await c.query('insert into orders (id, customer_id, item, status, total_cents, ordered_on) values ($1, $2, $3, $4, $5, $6) on conflict do nothing', [o.id, o.customerId, o.item, o.status, o.cents, o.date]);
  });
}
