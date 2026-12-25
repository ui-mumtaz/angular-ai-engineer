/** Only for the container run of lesson 33: our real server parts with a made-up model that needs `ANSWER_SECONDS` for one answer.
 *  docker run -v "<this file>:/app/server/slow.mjs:ro" … node slow.mjs */
import express from 'express';
import { createApp } from './dist/http/app.js';
import { Health } from './dist/telemetry/health.js';
import { stopCleanly } from './dist/telemetry/stop.js';

const model = { name: 'claude-mock', model: 'slow', async *streamText() {
  for (let i = 1; i <= Number(process.env.ANSWER_SECONDS); i++) { await new Promise((r) => setTimeout(r, 1_000)); yield { type: 'delta', text: `piece ${i} ` }; }
  yield { type: 'done', provider: 'claude-mock', model: 'slow', finish: 'complete' };
} };
const health = new Health(), server = express().use(health.routes()).use(createApp(model, undefined, () => {})).listen(3100);
const stop = stopCleanly(server, health);
if (process.env.CLEAN !== 'no') process.on('SIGTERM', () => { void stop('SIGTERM').then(() => process.exit(0)); });
