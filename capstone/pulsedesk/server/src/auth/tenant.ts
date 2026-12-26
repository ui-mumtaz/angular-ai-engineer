import type { Pool, PoolClient } from 'pg';
import { inTransaction } from '../db/db.js';
import type { Who } from '../tools/who.js';

/**
 * Every question about customer data goes through here. The database gets to know the customer, and it filters by itself.
 * Both settings are "local": they end with the transaction, so the next request that gets this connection starts with nothing.
 */
export const asCustomer = <T>(pool: Pool, who: Pick<Who, 'customerId' | 'userId'>, work: (c: PoolClient) => Promise<T>): Promise<T> =>
  inTransaction(pool, async (c) => {
    await c.query('set local role pulsedesk_app'); // the owner of a table and a superuser are not filtered at all
    await c.query("select set_config('app.customer_id', $1, true), set_config('app.user_id', $2, true)", [who.customerId, who.userId]);
    return work(c);
  });
