import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { toNodeHandler } from '@modelcontextprotocol/node';
import express from 'express';
import type { Pool } from 'pg';
import { PgRuns } from './agent/run-store.js';
import { DeskAi, type FullProvider } from './ai/desk-ai.js';
import { Approvals } from './approvals/approvals.js';
import { DemoPayments, type Payments } from './approvals/payments.js';
import { orderTools } from './auth/orders.js';
import { Accounts } from './auth/sessions.js';
import { Assistant } from './desk/assistant.js';
import { Conversations } from './desk/conversations.js';
import { Tickets } from './desk/tickets.js';
import { headers, ownPagesOnly, whoIs } from './http/door.js';
import { mount, onProblem } from './http/route.js';
import { routes } from './http/routes.js';
import { Documents } from './knowledge/documents.js';
import { createMcpEndpoint } from './mcp/http.js';
import { DbTokens } from './mcp/tokens.js';
import type { Embedder } from './rag/embed.js';
import { HybridIndex } from './rag/hybrid.js';
import { ingest } from './rag/ingest.js';
import { PgIndex } from './rag/pg-index.js';
import { logEvent } from './telemetry/log.js';
import type { Health } from './telemetry/health.js';
import { observeRequests } from './telemetry/http.js';
import { auditLog, type Audit } from './tools/audit.js';
import { NOBODY_SPECIAL } from './tools/who.js';
import { UsageLedger } from './usage/ledger.js';
import { MeteredEmbedder } from './usage/metered.embedder.js';
import { RateLimit, rateLimit } from './usage/rate-limit.js';

export interface DeskOptions {
  pool: Pool;
  models: readonly FullProvider[];
  embedder: Embedder;
  publicUrl: string;
  dailyUsd: (customerId: string) => number;
  health: Health;
  payments?: Payments;
  audit?: Audit;
  proxies?: number;
  limit?: RateLimit;
}
const PAGES = fileURLToPath(new URL('../../client/dist/client/browser/', import.meta.url));

/** The whole application, put together in one place. Everything comes in from outside, so a test can build the same one with other parts. */
export async function createDesk(o: DeskOptions) {
  const { pool } = o, ledger = new UsageLedger(pool, o.dailyUsd), ai = new DeskAi(o.models, ledger), accounts = new Accounts(pool), audit = o.audit ?? auditLog;
  const embedder = new MeteredEmbedder(o.embedder, ledger);
  const index = new HybridIndex(pool, embedder, { onProblem: (what) => logEvent('warn', 'weaker_search', { error: what.slice(0, 40) }) });
  const approvals = new Approvals(pool, o.payments ?? new DemoPayments(pool), () => logEvent('error', 'refund_failed'));
  const tickets = new Tickets(pool, ai, index), conversations = new Conversations(pool), tokens = new DbTokens(pool);
  const assistant = new Assistant(ai, { pool, index, approvals, tickets }, conversations, accounts, new PgRuns(pool), audit, [new URL(o.publicUrl).hostname]);

  const open = new Set<Promise<unknown>>();
  const later = (work: () => Promise<unknown>) => {
    const p: Promise<unknown> = work().catch((err: Error) => logEvent('error', 'later_failed', { error: err.name })).finally(() => open.delete(p));
    open.add(p);
  };

  const mcpUrl = new URL('/mcp', o.publicUrl).href;
  const mcp = createMcpEndpoint({ url: mcpUrl, tokens, findUser: (id) => accounts.byId(id), tools: orderTools(pool), helpFor: () => index.for(NOBODY_SPECIAL), pages: await ingest(), audit });
  const list = routes({ pool, accounts, ai, assistant, conversations, tickets, approvals, documents: new Documents(pool, new PgIndex(pool, embedder)), index, tokens, mcpUrl, later });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', o.proxies ?? 0);
  app.use(o.health.routes(), observeRequests(), headers);
  app.all('/mcp', rateLimit(new RateLimit({ burst: 30, perMinute: 60 }), (req) => req.ip ?? 'unknown'), toNodeHandler(mcp)); // no cookie in here: a program shows a token
  app.use(ownPagesOnly, whoIs(accounts));
  mount(app, list, o.limit);
  app.use('/api', (_req, res) => { res.status(res.locals.who ? 404 : 401).json({ code: 'unknown', message: 'There is nothing here.', retryable: false }); });
  if (existsSync(PAGES)) {
    app.use(express.static(PAGES, { index: false, maxAge: '1h' }));
    app.get('/{*page}', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile('index.html', { root: PAGES }); }); // the router of Angular finds the page
  }
  app.use(onProblem);

  /** At the start, and every minute: everything that a crash or a tired provider has left behind. */
  const cleanUp = async () => { await approvals.finishOpen(); await assistant.recover(); await tickets.triageOpen(); };
  return { app, routes: list, ai, index, tickets, assistant, conversations, approvals, accounts, cleanUp, later, idle: () => Promise.allSettled([...open]), close: () => mcp.close() };
}
