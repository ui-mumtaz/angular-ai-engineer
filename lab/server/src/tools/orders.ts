import { z } from 'zod';
import { defineTool } from './tool.js';

interface Order { id: string; customerId: string; item: string; status: 'processing' | 'active' | 'refunded'; total: string; date: string }

/** Demo data. A real application asks its database here. */
const ORDERS: Order[] = [
  { id: 'ORD-1042', customerId: 'cus_a', item: '5 extra seats', status: 'processing', total: '60.00 USD', date: '2026-12-22' },
  { id: 'ORD-1038', customerId: 'cus_a', item: 'Team plan, 1 year', status: 'active', total: '480.00 USD', date: '2026-11-03' },
  { id: 'ORD-1040', customerId: 'cus_b', item: 'Starter plan, 1 year', status: 'refunded', total: '120.00 USD', date: '2026-11-19' },
];
const visible = ({ customerId: _, ...order }: Order) => order;

export const getOrder = defineTool({
  name: 'get_order',
  description: 'Returns item, status, total and date of one order of the signed-in customer. Use it when the customer names an order number. If you only know that they mean "my last order", use list_orders.',
  needs: 'orders:read',
  input: z.object({ order_id: z.string().regex(/^ORD-\d{4}$/).describe('Order number, for example ORD-1234') }),
  async run({ order_id }, { who }) {
    // Another customer's order and an order that doesn't exist look the same from outside.
    const order = ORDERS.find((o) => o.id === order_id && o.customerId === who.customerId);
    return order ? visible(order) : { error: 'order_not_found' };
  },
});

export const listOrders = defineTool({
  name: 'list_orders',
  description: 'Returns the orders of the signed-in customer, newest first. Use it when the customer asks about their orders without an order number.',
  needs: 'orders:read',
  input: z.object({ limit: z.number().int().min(1).max(10).describe('How many orders; use 3 if the customer does not say') }),
  async run({ limit }, { who }) {
    return { orders: ORDERS.filter((o) => o.customerId === who.customerId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit).map(visible) };
  },
});

export const orderTools = [getOrder, listOrders];
