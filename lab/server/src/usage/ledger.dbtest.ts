/** Needs the course database: docker compose up -d --wait. Run: npm run test:usage. It creates and deletes its own database. */
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import type pg from 'pg';
import type { AiProvider, ModelEvent } from '../ai/contract.js';
import { ProviderError } from '../ai/provider-error.js';
import { connect, migrate } from '../db/db.js';
import { BudgetError, UsageLedger } from './ledger.js';
import { MeteredProvider } from './metered.provider.js';

const NAME = 'course_m11_test', C = { customerId: 'cus_a', feature: 'answer' };
const REQ = { instructions: 'x'.repeat(300), input: 'y'.repeat(300), maxOutputTokens: 1_000 };
let pool: pg.Pool;
const rows = async () => (await pool.query('select customer_id, status, reserved_usd::float reserved, cost_usd::float cost, input_tokens, output_tokens, error from usage_events order by id')).rows;
const model = (run: () => Promise<unknown>) => ({ name: 'openai', model: 'gpt-6-luna', generateText: run }) as unknown as AiProvider;
const OK = { text: 'hi', finish: 'complete', provider: 'openai', model: 'gpt-6-luna', usage: { inputTokens: 200, outputTokens: 100 }, providerRequestId: 'req_1' };

before(async () => {
  const admin = connect();
  await admin.query(`drop database if exists ${NAME} with (force)`); await admin.query(`create database ${NAME}`); await admin.end();
  const url = new URL(process.env.DATABASE_URL ?? 'postgres://course:localdev@127.0.0.1:5433/course'); url.pathname = `/${NAME}`;
  pool = connect(url.href); await migrate(pool);
});
beforeEach(async () => { await pool.query('truncate usage_events'); });
after(async () => { await pool?.end(); const admin = connect(); await admin.query(`drop database if exists ${NAME} with (force)`); await admin.end(); });

test('every call is one row with its real price, and no text', async () => {
  await new MeteredProvider(model(async () => OK), new UsageLedger(pool, () => 1), C).generateText(REQ);
  assert.deepEqual(await rows(), [{ customer_id: 'cus_a', status: 'done', reserved: 0.000525, cost: 0.00007, input_tokens: 200, output_tokens: 100, error: null }]);
});
test('ten requests at the same moment cannot spend more than the budget', async () => {
  let calls = 0, refused = 0, finish = () => {}; const allDecided = new Promise<void>((r) => { finish = r; });
  const p = new MeteredProvider(model(async () => { if (++calls + refused === 10) finish(); await allDecided; return OK; }), new UsageLedger(pool, () => 0.0016), C); // no call ends before the last one has asked
  await Promise.all(Array.from({ length: 10 }, () => p.generateText(REQ).catch((e) => { assert.ok(e instanceof BudgetError); if (calls + ++refused === 10) finish(); })));
  assert.deepEqual([calls, refused], [3, 7]);
});
test('the budget of one customer does not stop another one', async () => {
  const l = new UsageLedger(pool, (c) => (c === 'cus_a' ? 0 : 1));
  await assert.rejects(new MeteredProvider(model(async () => OK), l, C).generateText(REQ), BudgetError);
  await new MeteredProvider(model(async () => OK), l, { ...C, customerId: 'cus_b' }).generateText(REQ);
});
test('refused calls are free, but after a timeout we keep the reserved amount', async () => {
  const l = new UsageLedger(pool, () => 1);
  for (const kind of ['rate_limit', 'timeout'] as const) await assert.rejects(new MeteredProvider(model(async () => { throw new ProviderError(kind, 'openai'); }), l, C).generateText(REQ));
  assert.deepEqual((await rows()).map((r) => [r.status, r.cost, r.error]), [['failed', 0, 'rate_limit'], ['unknown', null, 'timeout']]);
});
test('a reader who leaves the stream does not get a free answer', async () => {
  const p = { name: 'openai', model: 'gpt-6-luna', async *streamText(): AsyncIterable<ModelEvent> { yield { type: 'delta', text: 'a' }; yield { type: 'delta', text: 'b' }; } } as unknown as AiProvider;
  for await (const _ of new MeteredProvider(p, new UsageLedger(pool, () => 1), C).streamText({ instructions: 'x', messages: [], maxOutputTokens: 100 })) break;
  assert.deepEqual((await rows()).map((r) => [r.status, r.error]), [['unknown', 'aborted']]);
});
test('yesterday is another budget', async () => {
  const l = new UsageLedger(pool, () => 0.0006), p = new MeteredProvider(model(async () => { throw new ProviderError('timeout', 'openai'); }), l, C);
  await assert.rejects(p.generateText(REQ), { kind: 'timeout' }); await assert.rejects(p.generateText(REQ), BudgetError);
  await pool.query("update usage_events set at = at - interval '1 day'"); await assert.rejects(p.generateText(REQ), { kind: 'timeout' });
});
