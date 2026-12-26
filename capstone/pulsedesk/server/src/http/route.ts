import express, { type ErrorRequestHandler, type Express, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { ProviderError, toHttp } from '../ai/provider-error.js';
import type { SignedIn } from '../auth/sessions.js';
import { logEvent } from '../telemetry/log.js';
import type { Permission, Who } from '../tools/who.js';
import { RateLimit, rateLimit } from '../usage/rate-limit.js';

/** An answer that isn't a success, in words for people. Throw it from any route. */
export class Problem extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly retryable = false) { super(message); }
}
export const notFound = (what: string) => new Problem(404, 'not_found', `There is no such ${what}.`); // also when it belongs to somebody else

export interface Asked<P, B> { who: SignedIn; params: P; body: B; req: Request; res: Response }
export interface Route {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  /** Required. A route without an answer to "who may do this?" doesn't compile. */
  needs: Permission | 'signed-in' | 'public';
  /** It calls a model, so there is a limit for each person. */
  costs?: true;
  params?: z.ZodType;
  body?: z.ZodType;
  /** The body is a file with this many bytes at most, and not JSON. */
  file?: number;
  /** What it returns is the JSON answer. Nothing: it has answered on its own. */
  handle(x: Asked<any, any>): Promise<unknown>;
}
/** Only for the types: `handle` gets exactly what the two schemas describe. */
export const route = <P extends z.ZodType = z.ZodType<Record<string, never>>, B extends z.ZodType = z.ZodType<undefined>>(
  r: Omit<Route, 'handle' | 'params' | 'body'> & { params?: P; body?: B; handle(x: Asked<z.infer<P>, z.infer<B>>): Promise<unknown> }) => r as Route;
export const uuid = z.object({ id: z.uuid() }), number = z.object({ id: z.string().regex(/^[1-9]\d{0,15}$/) });

const send = (res: Response, p: { status: number; code: string; message: string; retryable: boolean }) => { res.status(p.status).json({ code: p.code, message: p.message, retryable: p.retryable }); };
const say = (needs: Route['needs']): RequestHandler => (_req, res, next) => {
  const who = res.locals.who as Who | undefined;
  if (needs === 'public') return next();
  if (!who) return send(res, new Problem(401, 'sign_in', 'Please sign in.'));
  if (needs !== 'signed-in' && !who.can.has(needs)) return send(res, new Problem(403, 'forbidden', 'You may not do this.'));
  next();
};

/** The order is always the same: permission, limit, size, shape, and only then our code. */
export function mount(app: Express, routes: readonly Route[], limit = new RateLimit({ burst: 10, perMinute: 15 })) {
  const limited = rateLimit(limit, (req) => (req.res!.locals.who as Who).userId);
  for (const r of routes) {
    const steps: RequestHandler[] = [say(r.needs), ...(r.costs ? [limited] : []), r.file ? express.raw({ type: 'application/octet-stream', limit: r.file }) : express.json({ limit: '32kb' })];
    app[r.method.toLowerCase() as 'get'](r.path, ...steps, async (req, res) => {
      res.setHeader('Cache-Control', 'no-store');
      const params = (r.params ?? z.any()).safeParse(req.params);
      if (!params.success) throw notFound('page');
      const body = r.file ? { success: true as const, data: req.body } : (r.body ?? z.any()).safeParse(req.body);
      if (!body.success) throw new Problem(400, 'invalid', body.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ').slice(0, 300));
      const out = await r.handle({ who: res.locals.who, params: params.data, body: body.data, req, res });
      if (out !== undefined && !res.headersSent) res.json(out);
      else if (!res.headersSent && !res.writableEnded) res.status(204).end();
    });
  }
}

/** One place for everything that went wrong. An unknown error is only a name in our log, and a general sentence for the browser. */
export const onProblem: ErrorRequestHandler = (err, _req, res, _next) => {
  if (res.headersSent) return void res.end();
  if (err instanceof Problem) return send(res, err);
  if (err instanceof ProviderError) { const h = toHttp(err); return void res.status(h.status).json(h.body); }
  if (err?.type === 'entity.too.large') return send(res, new Problem(413, 'too_big', 'This is too big.'));
  if (err?.type === 'entity.parse.failed') return send(res, new Problem(400, 'invalid', 'This is not valid JSON.'));
  logEvent('error', 'route_failed', { error: (err as { code?: string }).code ?? (err as Error).name });
  send(res, new Problem(500, 'failed', 'Something went wrong on our side. Please try again.', true));
};
