import express from 'express';
import { z } from 'zod';
import { OrderId } from '../auth/orders.js';
import { needs, whoOf } from '../auth/secured.js';
import type { Approvals } from './approvals.js';

const Decision = z.object({ decision: z.enum(['approve', 'reject']), amountCents: z.number().int().positive(), note: z.string().trim().max(500).default('') }).strict()
  .refine((d) => d.decision === 'approve' || d.note, { path: ['note'], message: 'A "no" needs a reason' });
const SAY: Record<string, [number, string]> = {
  not_found: [404, 'There is no such request.'], own_request: [403, 'You asked for this refund, so another person has to decide.'],
  changed: [409, 'The amount is not the one on your screen. Please look at it again.'], expired: [409, 'This request has expired.'], already_decided: [409, 'Somebody was faster.'],
};

export function approvalRoutes(approvals: Approvals) {
  const r = express.Router();
  r.use(express.json({ limit: '8kb' }));
  r.get('/api/approvals', needs('refunds:approve'), async (_req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json(await approvals.list(whoOf(res))); });
  r.get('/api/approvals/:id/history', needs('refunds:approve'), async (req, res) => {
    const id = z.uuid().safeParse(req.params.id);
    res.json(id.success ? await approvals.history(whoOf(res), id.data) : []);
  });
  r.post('/api/approvals/:id/decision', needs('refunds:approve'), async (req, res) => {
    const id = z.uuid().safeParse(req.params.id), body = Decision.safeParse(req.body);
    if (!id.success || !body.success) return res.status(400).json({ code: 'invalid', message: body.error?.issues[0]?.message ?? 'Unknown request', retryable: false });
    const d = await approvals.decide(whoOf(res), id.data, body.data);
    if (!('error' in d)) return res.json(d);
    const [status, message] = SAY[d.error]!;
    res.status(status).json({ code: d.error, message: d.by ? `${message} It is ${d.status}, decided by ${d.by}.` : message, retryable: false });
  });
  r.post('/api/refund-requests', needs('refunds:request'), async (req, res) => {
    const body = z.object({ orderId: OrderId, reason: z.string().trim().min(1).max(500), requestId: z.uuid() }).strict().safeParse(req.body); // no amount in here
    if (!body.success) return res.status(400).json({ code: 'invalid', message: 'Body must be { orderId, reason, requestId }.', retryable: false });
    const a = await approvals.request(whoOf(res), body.data);
    if ('error' in a) return res.status(a.error === 'order_not_found' ? 404 : 409).json({ code: a.error, message: a.error === 'order_not_found' ? 'There is no such order.' : 'This order was already refunded.', retryable: false });
    res.status(a.already ? 200 : 201).json(a);
  });
  return r;
}
