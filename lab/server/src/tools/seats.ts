import { z } from 'zod';
import { defineTool } from './tool.js';

export const MAX_SEATS = 30;

/** Demo data again: seats per customer. The tool changes it, so every test makes its own. */
export function createSeats(seats: Record<string, number> = { cus_a: 20, cus_b: 5 }) {
  let next = 1043;
  const addSeats = defineTool({
    name: 'add_seats',
    description: 'Adds paid seats to the plan of the signed-in customer and returns the new order. This costs 12.00 USD per seat. Use it only when the customer clearly asks to add seats and names a number. Never use it for a question about seats or prices.',
    needs: 'seats:add', changes: true,
    input: z.object({ seats: z.number().int().min(1).max(5).describe('How many seats to add, for example 2') }),
    async run({ seats: n }, { who }) {
      const now = seats[who.customerId] ?? 0;
      if (now + n > MAX_SEATS) return { error: 'plan_limit', seats_now: now, seats_max: MAX_SEATS };
      seats[who.customerId] = now + n;
      return { order_id: `ORD-${next++}`, seats_added: n, seats_now: now + n, total: `${(n * 12).toFixed(2)} USD` };
    },
    ref: (out) => (out as { order_id?: string }).order_id,
  });
  return { addSeats, count: (customerId: string) => seats[customerId] ?? 0 };
}
