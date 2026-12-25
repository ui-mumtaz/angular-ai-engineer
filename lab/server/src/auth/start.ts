import type { Express } from 'express';
import type { ToolProvider } from '../ai/contract.js';
import { Approvals } from '../approvals/approvals.js';
import { DemoPayments } from '../approvals/payments.js';
import { approvalRoutes } from '../approvals/routes.js';
import { requestRefund } from '../approvals/tool.js';
import { connect, migrate } from '../db/db.js';
import { createSeats } from '../tools/seats.js';
import { dbOrderTools } from './orders.js';
import { secured } from './secured.js';

/** Used by main.ts: database first, and then the door in front of the application. */
export async function securedLab(inside: Express, provider: ToolProvider) {
  const pool = connect();
  const fresh = await migrate(pool);
  console.log(`[db] ready, new migrations: ${fresh.join(', ') || 'none'}`);
  const approvals = new Approvals(pool, new DemoPayments(pool));
  const goOn = () => approvals.finishOpen().then((n) => { if (n) console.log(`[approvals] finished ${n} open refunds`); }, (err: Error) => console.error(`[approvals] ${err.name}`));
  await goOn(); // what a crash has interrupted
  setInterval(goOn, 60_000).unref();
  return secured(pool, inside, { provider, tools: [...dbOrderTools(pool), createSeats().addSeats, requestRefund(approvals)], more: approvalRoutes(approvals) });
}
