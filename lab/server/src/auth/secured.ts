import express, { type Express, type RequestHandler, type Response } from 'express';
import type { Pool } from 'pg';
import { z } from 'zod';
import type { ToolProvider } from '../ai/contract.js';
import { toHttp, toProviderError } from '../ai/provider-error.js';
import { safeAnswer } from '../security/safe-answer.js';
import type { Tool } from '../tools/tool.js';
import type { Permission } from '../tools/who.js';
import { RateLimit, rateLimit } from '../usage/rate-limit.js';
import { findOrder, OrderId, ordersOf } from './orders.js';
import { Accounts, MAX_HOURS, type SignedIn } from './sessions.js';

/** "__Host-" is a promise that the browser checks: only over a secure connection, only for this host, for all paths. */
export const COOKIE = '__Host-session';
const COOKIE_RULES = 'Path=/; Secure; HttpOnly; SameSite=Lax';
/** Everything else needs a sign-in. A forgotten line in this list locks a page, it never opens one. */
const PUBLIC = new Set(['GET /api/health', 'POST /api/sign-in', 'POST /api/sign-out']);

const problem = (res: Response, status: number, code: string, message: string) => res.status(status).json({ code, message, retryable: false });
export const whoOf = (res: Response): SignedIn => res.locals.who as SignedIn;
export const tokenIn = (cookies = '') => cookies.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

/** The browser adds the cookie to every request to us, also when another website has sent it. This header tells us who did, and a page can't fake it. */
const ownPagesOnly: RequestHandler = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('sec-fetch-site') === 'same-origin') return next();
  problem(res, 403, 'other_site', 'This request did not come from our own page.');
};

export const needs = (permission: Permission): RequestHandler => (_req, res, next) =>
  (whoOf(res).can.has(permission) ? next() : problem(res, 403, 'forbidden', 'You may not do this.'));

/** One door in front of the whole application. Routes that somebody adds later are behind it, too. `more` is for them. */
export function secured(pool: Pool, inside: Express, options: { accounts?: Accounts; provider?: ToolProvider; tools?: readonly Tool[]; more?: RequestHandler } = {}) {
  const accounts = options.accounts ?? new Accounts(pool), app = express();
  app.disable('x-powered-by');
  app.use(ownPagesOnly);
  app.use(async (req, res, next) => {
    const token = tokenIn(req.headers.cookie);
    res.locals.who = token && await accounts.find(token);
    if (res.locals.who || PUBLIC.has(`${req.method} ${req.path}`)) return next();
    problem(res, 401, 'sign_in', 'Please sign in.');
  });
  const body = express.json({ limit: '32kb' });

  app.post('/api/sign-in', body, async (req, res) => {
    const input = z.object({ email: z.string().min(3).max(200), password: z.string().min(1).max(200) }).safeParse(req.body);
    if (!input.success) return problem(res, 400, 'invalid', 'Please enter an email address and a password.');
    const r = await accounts.signIn(input.data.email, input.data.password);
    console.log(`[auth] sign-in ${typeof r === 'string' ? r : 'ok'}`); // no address and no password: people type a password into the wrong field
    if (r === 'too_many') return problem(res, 429, r, 'Too many tries. Please wait 15 minutes.');
    if (r === 'wrong') return problem(res, 401, r, 'The email address or the password is wrong.');
    const old = tokenIn(req.headers.cookie);
    if (old) await accounts.signOut(old);
    res.setHeader('Set-Cookie', `${COOKIE}=${r.token}; ${COOKIE_RULES}; Max-Age=${MAX_HOURS * 3600}`);
    res.json(me((await accounts.find(r.token))!));
  });
  app.post('/api/sign-out', async (req, res) => {
    const token = tokenIn(req.headers.cookie);
    if (token) await accounts.signOut(token); // the row counts, not the cookie: somebody may have a copy of the cookie
    res.setHeader('Set-Cookie', `${COOKIE}=; ${COOKIE_RULES}; Max-Age=0`);
    res.status(204).end();
  });
  app.get('/api/me', (_req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json(me(whoOf(res))); });

  app.get('/api/orders', needs('orders:read'), async (_req, res) => { res.json(await ordersOf(pool, whoOf(res), 20)); });
  app.get('/api/orders/:id', needs('orders:read'), async (req, res) => {
    const id = OrderId.safeParse(req.params.id);
    const order = id.success ? await findOrder(pool, whoOf(res), id.data) : undefined;
    if (!order) return problem(res, 404, 'not_found', 'There is no such order.'); // the same answer for "not yours" and "doesn't exist"
    res.json(order);
  });

  const limited = rateLimit(new RateLimit({ burst: 20, perMinute: 20 }), (req) => whoOf(req.res!).userId); // one bucket for each person
  app.post('/api/assistant', limited, body, async (req, res) => {
    const input = z.object({ question: z.string().trim().min(1).max(2000), requestId: z.uuid() }).strict().safeParse(req.body); // no customer id in here
    if (!input.success || !options.provider) return problem(res, 400, 'invalid', 'Body must be { question, requestId }.');
    const left = new AbortController(); res.on('close', () => left.abort());
    try {
      const a = await safeAnswer(options.provider, options.tools ?? [], whoOf(res), [{ role: 'user', content: input.data.question }], { requestId: input.data.requestId, left: left.signal });
      res.json({ text: a.text, finish: a.finish, stopped: a.stopped, linksRemoved: a.linksRemoved });
    } catch (err) { if (left.signal.aborted) return; const http = toHttp(toProviderError(err, options.provider.name)); res.status(http.status).json(http.body); }
  });
  if (options.more) app.use(options.more);
  app.use(inside);
  return app;
}
const me = (w: SignedIn) => ({ name: w.name, can: [...w.can] });
