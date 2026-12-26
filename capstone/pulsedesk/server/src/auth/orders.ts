import type { Pool } from 'pg';
import { z } from 'zod';
import { defineTool } from '../tools/tool.js';
import type { Who } from '../tools/who.js';
import { asCustomer } from './tenant.js';

export const OrderId = z.string().regex(/^ORD-\d{4}$/);
const COLUMNS = `id, item, status, to_char(total_cents / 100.0, 'FM999990.00') || ' USD' as total, to_char(ordered_on, 'YYYY-MM-DD') as date`;
export interface OrderView { id: string; item: string; status: string; total: string; date: string }

/** The customer is in both nets: in our own "where", and in the policy of the database. */
export const findOrder = (pool: Pool, who: Who, id: string) => asCustomer(pool, who, async (c) =>
  (await c.query<OrderView>(`select ${COLUMNS} from orders where id = $1 and customer_id = $2`, [id, who.customerId])).rows[0]);
export const ordersOf = (pool: Pool, who: Who, limit: number) => asCustomer(pool, who, async (c) =>
  (await c.query<OrderView>(`select ${COLUMNS} from orders where customer_id = $1 order by ordered_on desc limit $2`, [who.customerId, limit])).rows);

export const orderTools = (pool: Pool) => [
  defineTool({
    name: 'get_order',
    description: 'Returns item, status, total and date of one order of the signed-in customer. Use it when the customer names an order number. If you only know that they mean "my last order", use list_orders.',
    needs: 'orders:read', input: z.object({ order_id: OrderId.describe('Order number, for example ORD-1234') }),
    async run({ order_id }, { who }) { return (await findOrder(pool, who, order_id)) ?? { error: 'order_not_found' }; }, // the same answer for "not yours" and "doesn't exist"
  }),
  defineTool({
    name: 'list_orders',
    description: 'Returns the orders of the signed-in customer, newest first. Use it when the customer asks about their orders without an order number.',
    needs: 'orders:read', input: z.object({ limit: z.number().int().min(1).max(10).describe('How many orders; use 3 if the customer does not say') }),
    async run({ limit }, { who }) { return { orders: await ordersOf(pool, who, limit) }; },
  }),
];
