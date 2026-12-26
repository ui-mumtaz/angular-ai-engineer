import { once } from 'node:events';
import type { Pool } from 'pg';
import { z } from 'zod';
import type { DeskAi } from '../ai/desk-ai.js';
import type { Approvals } from '../approvals/approvals.js';
import { findOrder, OrderId, ordersOf } from '../auth/orders.js';
import { MAX_HOURS, type Accounts, type SignedIn } from '../auth/sessions.js';
import type { Assistant } from '../desk/assistant.js';
import type { Conversations } from '../desk/conversations.js';
import type { Tickets } from '../desk/tickets.js';
import type { Documents } from '../knowledge/documents.js';
import { LIMITS, UploadError } from '../knowledge/parse.js';
import { exactQuote } from '../knowledge/quote.js';
import type { DbTokens } from '../mcp/tokens.js';
import { askKnowledge } from '../rag/ask.js';
import type { HybridIndex } from '../rag/hybrid.js';
import { logEvent } from '../telemetry/log.js';
import { usageReport } from '../usage/report.js';
import { clearCookie, sessionCookie, tokenIn } from './door.js';
import { notFound, number, Problem, route, uuid, type Route } from './route.js';

export interface App {
  pool: Pool; accounts: Accounts; ai: DeskAi; assistant: Assistant; conversations: Conversations; tickets: Tickets; approvals: Approvals;
  documents: Documents; index: HybridIndex; tokens: DbTokens; mcpUrl: string;
  /** Work that goes on after the answer. The server waits for it before it stops. */
  later(work: () => Promise<unknown>): void;
}

const text = (max: number) => z.string().trim().min(1).max(max);
const me = (w: SignedIn) => ({ name: w.name, can: [...w.can] });
const REFUND: Record<string, [number, string]> = {
  not_found: [404, 'There is no such request.'], own_request: [403, 'You asked for this refund, so another person has to decide.'],
  changed: [409, 'The amount is not the one on your screen. Please look at it again.'], expired: [409, 'This request has expired.'], already_decided: [409, 'Somebody was faster.'],
};

/** Every address of this server in one list. A test and the audit walk through it, so nobody can add a door in secret. */
export function routes(a: App): Route[] {
  return [
    route({ method: 'POST', path: '/api/sign-in', needs: 'public', body: z.object({ email: z.string().min(3).max(200), password: z.string().min(1).max(200) }).strict(), async handle({ body, req, res }) {
      const r = await a.accounts.signIn(body.email, body.password);
      logEvent('info', typeof r === 'string' ? `sign_in_${r}` : 'sign_in_ok'); // no address: people type a password into the wrong field
      if (r === 'too_many') throw new Problem(429, r, 'Too many tries. Please wait 15 minutes.');
      if (r === 'wrong') throw new Problem(401, r, 'The email address or the password is wrong.');
      const old = tokenIn(req.headers.cookie);
      if (old) await a.accounts.signOut(old);
      res.setHeader('Set-Cookie', sessionCookie(r.token, MAX_HOURS));
      return me((await a.accounts.find(r.token))!);
    } }),
    route({ method: 'POST', path: '/api/sign-out', needs: 'public', async handle({ req, res }) {
      const token = tokenIn(req.headers.cookie);
      if (token) await a.accounts.signOut(token); // the row counts, not the cookie: somebody may have a copy of the cookie
      res.setHeader('Set-Cookie', clearCookie());
    } }),
    route({ method: 'GET', path: '/api/me', needs: 'signed-in', async handle({ who }) { return me(who); } }),

    // The assistant
    route({ method: 'GET', path: '/api/conversations', needs: 'help:read', async handle({ who }) { return a.conversations.list(who); } }),
    route({ method: 'POST', path: '/api/conversations', needs: 'help:read', body: z.object({ title: text(4_000) }).strict(), async handle({ who, body }) { return a.conversations.create(who, body.title); } }),
    route({ method: 'GET', path: '/api/conversations/:id', needs: 'help:read', params: uuid, async handle({ who, params }) { const m = await a.conversations.read(who, params.id); if (!m) throw notFound('conversation'); return m; } }),
    route({ method: 'DELETE', path: '/api/conversations/:id', needs: 'help:read', params: uuid, async handle({ who, params }) { if (!await a.conversations.remove(who, params.id)) throw notFound('conversation'); } }),
    route({ method: 'POST', path: '/api/conversations/:id/questions', needs: 'help:read', costs: true, params: uuid, body: z.object({ question: text(4_000), requestId: z.uuid() }).strict(), async handle({ who, params, body, res }) {
      const started = await a.conversations.ask(who, params.id, body.requestId, body.question);
      if (started === 'not_found') throw notFound('conversation');
      if (started === 'running') throw new Problem(409, 'running', 'We are still working on this question. Please open the conversation again in a moment.', true);
      await stream(res, async (event) => {
        if (started !== 'new') return event({ type: 'answer', message: started.answer });
        const work = a.assistant.answer(who, { conversationId: params.id, requestId: body.requestId }, body.question, (label) => void event({ type: 'step', label }));
        a.later(() => work); // the browser may leave: the answer still gets into the conversation
        await event({ type: 'answer', message: await work });
      });
    } }),
    route({ method: 'POST', path: '/api/messages/:id/helpful', needs: 'help:read', params: number, body: z.object({ helpful: z.boolean() }).strict(), async handle({ who, params, body }) { if (!await a.conversations.helpful(who, params.id, body.helpful)) throw notFound('message'); } }),

    // Tickets, for both sides
    route({ method: 'GET', path: '/api/tickets', needs: 'handover:create', async handle({ who }) { return a.tickets.mine(who); } }),
    route({ method: 'POST', path: '/api/tickets', needs: 'handover:create', costs: true, body: z.object({ text: text(4_000), requestId: z.uuid() }).strict(), async handle({ who, body, res }) {
      const id = await a.tickets.create(who, { source: 'form', ...body });
      a.later(() => a.tickets.triageOpen());
      res.status(201); return { id };
    } }),
    route({ method: 'GET', path: '/api/tickets/:id/replies', needs: 'signed-in', params: number, async handle({ who, params }) { const r = await a.tickets.replies(who, params.id); if (!r) throw notFound('ticket'); return r; } }),
    route({ method: 'POST', path: '/api/tickets/:id/replies', needs: 'signed-in', params: number, body: z.object({ text: text(4_000), requestId: z.uuid(), usedDraft: z.boolean().optional() }).strict(), async handle({ who, params, body, res }) { if (!await a.tickets.reply(who, params.id, body)) throw notFound('ticket'); res.status(201); return { ok: true }; } }),
    route({ method: 'GET', path: '/api/inbox', needs: 'tickets:answer', async handle({ who }) { return a.tickets.inbox(who); } }),
    route({ method: 'POST', path: '/api/tickets/:id/draft', needs: 'tickets:answer', costs: true, params: number, async handle({ who, params }) { const d = await a.tickets.draft(who, params.id); if (!d) throw notFound('ticket'); return d; } }),
    route({ method: 'POST', path: '/api/tickets/:id/close', needs: 'tickets:answer', params: number, async handle({ who, params }) { if (!await a.tickets.close(who, params.id)) throw notFound('ticket'); } }),

    // Orders and refunds
    route({ method: 'GET', path: '/api/orders', needs: 'orders:read', async handle({ who }) { return ordersOf(a.pool, who, 20); } }),
    route({ method: 'GET', path: '/api/orders/:id', needs: 'orders:read', params: z.object({ id: OrderId }), async handle({ who, params }) { const o = await findOrder(a.pool, who, params.id); if (!o) throw notFound('order'); return o; } }),
    route({ method: 'POST', path: '/api/refund-requests', needs: 'refunds:request', body: z.object({ orderId: OrderId, reason: text(500), requestId: z.uuid() }).strict(), async handle({ who, body, res }) { // no amount in here
      const r = await a.approvals.request(who, body);
      if ('error' in r) throw r.error === 'order_not_found' ? notFound('order') : new Problem(409, r.error, 'This order was already refunded.');
      res.status(r.already ? 200 : 201); return r;
    } }),
    route({ method: 'GET', path: '/api/approvals', needs: 'refunds:approve', async handle({ who }) { return a.approvals.list(who); } }),
    route({ method: 'GET', path: '/api/approvals/:id/history', needs: 'refunds:approve', params: uuid, async handle({ who, params }) { return a.approvals.history(who, params.id); } }),
    route({ method: 'POST', path: '/api/approvals/:id/decision', needs: 'refunds:approve', params: uuid,
      body: z.object({ decision: z.enum(['approve', 'reject']), amountCents: z.number().int().positive(), note: z.string().trim().max(500).default('') }).strict().refine((d) => d.decision === 'approve' || d.note, { path: ['note'], message: 'A "no" needs a reason' }),
      async handle({ who, params, body }) {
        const d = await a.approvals.decide(who, params.id, body);
        if (!('error' in d)) return d;
        const [status, message] = REFUND[d.error]!;
        throw new Problem(status, d.error, d.by ? `${message} It is ${d.status}, decided by ${d.by}.` : message);
      } }),

    // Knowledge
    route({ method: 'GET', path: '/api/documents', needs: 'help:read', async handle({ who }) { return a.documents.list(who); } }),
    route({ method: 'POST', path: '/api/documents', needs: 'docs:write', costs: true, file: LIMITS.bytes, async handle({ who, req, res }) { // the name is in a header, never in the address: addresses end up in logs
      let name = ''; try { name = decodeURIComponent(req.get('x-file-name') ?? ''); } catch { /* not a valid name: refused below */ }
      if (!name || !Buffer.isBuffer(req.body)) throw new Problem(400, 'invalid', 'Send the file as application/octet-stream, with its name in x-file-name');
      try { const { file, title, passages, changed } = await a.documents.add(who, name, req.body); res.status(201); return { file, title, passages, changed }; }
      catch (err) { if (err instanceof UploadError) throw new Problem(err.code === 'busy' ? 503 : 422, err.code, err.message, err.code === 'busy'); throw err; }
    } }),
    route({ method: 'GET', path: '/api/passages/:id', needs: 'help:read', params: z.object({ id: z.string().max(300) }), async handle({ who, params }) { const p = await a.documents.passage(who, params.id); if (!p) throw notFound('source'); return p; } }),
    route({ method: 'POST', path: '/api/knowledge/ask', needs: 'help:read', costs: true, body: z.object({ question: text(1_000) }).strict(), async handle({ who, body }) {
      const r = await askKnowledge(a.ai.for(who, 'knowledge'), a.index.for(who), body.question), textOf = (id: string) => r.hits.find((h) => h.passage.id === id)!.passage.text;
      return { outcome: r.outcome, text: r.text, citations: r.citations.map((c) => ({ ...c, quote: exactQuote(textOf(c.id), c.quote) ?? c.quote })) };
    } }),

    // For our own team, and for other programs
    route({ method: 'GET', path: '/api/usage', needs: 'usage:read', async handle({ who }) { return usageReport(a.pool, who); } }),
    route({ method: 'POST', path: '/api/mcp-tokens', needs: 'mcp:use', async handle({ who, res }) { res.status(201); return { url: a.mcpUrl, ...await a.tokens.issue(who, a.mcpUrl) }; } }),
    route({ method: 'DELETE', path: '/api/mcp-tokens', needs: 'mcp:use', async handle({ who }) { await a.tokens.revokeAll(who); } }),
  ];
}

type AskEvent = { type: 'step'; label: string } | { type: 'answer'; message: unknown } | { type: 'error'; code: string; message: string };
/** Every stream ends with exactly one `answer` or `error`. If neither arrives, the browser knows that the line broke. */
async function stream(res: import('express').Response, work: (event: (e: AskEvent) => Promise<void>) => Promise<unknown>) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' });
  const gone = new AbortController();
  const beat = setInterval(() => { if (!gone.signal.aborted) res.write(': still here\n\n'); }, 10_000);
  res.on('close', () => { gone.abort(); clearInterval(beat); });
  const event = async (e: AskEvent) => {
    if (gone.signal.aborted) return; // nobody is reading; the work goes on
    if (!res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`)) await once(res, 'drain', { signal: gone.signal }).catch(() => {});
  };
  try { await work(event); }
  catch (err) { logEvent('error', 'answer_failed', { error: (err as Error).name }); await event({ type: 'error', code: 'failed', message: 'Something went wrong. Your question is saved. Please open the conversation again in a minute.' }); }
  finally { clearInterval(beat); res.end(); }
}
