import type { Express } from 'express';
import type { ToolProvider } from '../ai/contract.js';
import { connect, migrate } from '../db/db.js';
import { createSeats } from '../tools/seats.js';
import { dbOrderTools } from './orders.js';
import { secured } from './secured.js';

/** Used by main.ts: database first, and then the door in front of the application. */
export async function securedLab(inside: Express, provider: ToolProvider) {
  const pool = connect();
  const fresh = await migrate(pool);
  console.log(`[db] ready, new migrations: ${fresh.join(', ') || 'none'}`);
  return secured(pool, inside, { provider, tools: [...dbOrderTools(pool), createSeats().addSeats] });
}
