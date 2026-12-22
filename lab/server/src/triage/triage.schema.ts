import { z } from 'zod';

/** What the support desk needs from a raw customer message. */
export const TicketTriage = z.object({
  category: z.enum(['billing', 'bug', 'account', 'how_to', 'other']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  summary: z.string().min(1).max(200),
  customerSentiment: z.enum(['positive', 'neutral', 'frustrated', 'angry']),
  refundRequested: z.boolean(),
  // A refund is a consequential action: the model may flag it, a human approves it.
  needsHumanApproval: z.boolean(),
  // Null is the honest answer when the customer gave no order number. Without it, the model has to write something.
  orderId: z.string().max(40).nullable(),
});
export type TicketTriage = z.infer<typeof TicketTriage>;

export const MOCK_TRIAGE: TicketTriage = {
  category: 'billing', priority: 'high', summary: '[mock] Customer reports a duplicate charge.',
  customerSentiment: 'frustrated', refundRequested: true, needsHumanApproval: true, orderId: null,
};
