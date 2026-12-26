import { z } from 'zod';
import { OrderId } from '../auth/orders.js';
import { defineTool } from '../tools/tool.js';
import type { Approvals } from './approvals.js';

/** The most that a model can do about money: ask. There is no tool that approves, and there is no field for the amount. */
export const requestRefund = (approvals: Approvals) => defineTool({
  name: 'request_refund',
  description: 'Sends a refund request for one order of the signed-in customer to our support team. A person decides about it, usually within 2 working days. This tool does not refund anything. Use it only when the customer clearly asks for a refund and names an order number.',
  needs: 'refunds:request', changes: true,
  input: z.object({ order_id: OrderId.describe('Order number, for example ORD-1234'), reason: z.string().trim().min(1).max(500).describe('The reason in the words of the customer; "not given" if they do not say') }),
  async run({ order_id, reason }, { who, requestId }) {
    const r = await approvals.request(who, { orderId: order_id, reason, requestId });
    return 'error' in r ? r : { request_id: r.id, status: r.status, ...(r.already && { note: 'There was already a request for this order.' }) };
  },
  ref: (out) => (out as { request_id?: string }).request_id,
});
