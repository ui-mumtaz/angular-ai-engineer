import type { Pool } from 'pg';
import { z } from 'zod';
import { defineTool } from '../tools/tool.js';
import { getOrder, listOrders } from '../tools/orders.js';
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

/** The same two tools as before. Only the place where they look has changed, so the model sees no difference. */
export const dbOrderTools = (pool: Pool) => [
  defineTool({ name: getOrder.name, description: getOrder.description, needs: getOrder.needs, input: z.object({ order_id: OrderId.describe('Order number, for example ORD-1234') }),
    async run({ order_id }, { who }) { return (await findOrder(pool, who, order_id)) ?? { error: 'order_not_found' }; } }),
  defineTool({ name: listOrders.name, description: listOrders.description, needs: listOrders.needs, input: z.object({ limit: z.number().int().min(1).max(10).describe('How many orders; use 3 if the customer does not say') }),
    async run({ limit }, { who }) { return { orders: await ordersOf(pool, who, limit) }; } }),
];
