import type { UsageLedger } from './ledger.js';
import { MeteredProvider } from './metered.provider.js';
import { createApp } from '../http/app.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { ClaudeProvider } from '../ai/claude.provider.js';
import type { AiProvider } from '../ai/contract.js';
import { FallbackProvider } from '../ai/fallback.provider.js';
import { OpenAiProvider } from '../ai/openai.provider.js';
import { costUsd } from '../ai/pricing.js';
import { ProviderError, toHttp } from '../ai/provider-error.js';
import { AnswerCache, cacheKey, type CacheKey } from './answer-cache.js';
import { BreakerProvider } from './breaker.provider.js';
import { BudgetError } from './ledger.js';
import { maxCostUsd } from './metered.provider.js';
import { RateLimit, rateLimit } from './rate-limit.js';
import { claudeUsage, openAiUsage } from './tokens.js';

const REQ = { instructions: 'Be brief.', input: 'Hi', maxOutputTokens: 100 };
const net = (body: unknown) => { const seen: any[] = []; return { seen, fetch: (async (_u: unknown, i: RequestInit) => { seen.push(JSON.parse(String(i.body))); return Response.json(body); }) as unknown as typeof fetch }; };

test('the same request costs the same in our books, although the providers count differently', () => {
  const o = openAiUsage({ input_tokens: 1_500, output_tokens: 20, total_tokens: 1_520, input_tokens_details: { cached_tokens: 1_400, cache_write_tokens: 0 }, output_tokens_details: { reasoning_tokens: 0 } } as never)!;
  const c = claudeUsage({ input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 1_400, cache_creation_input_tokens: 0 });
  assert.deepEqual(o, c); assert.deepEqual(c, { inputTokens: 1_500, outputTokens: 20, cachedInputTokens: 1_400 });
});
test('Claude: a stable part gets its mark, the question does not, and written tokens are on the bill', async () => {
  const n = net({ id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }], usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 900, cache_read_input_tokens: 0 } });
  const r = await new ClaudeProvider('claude-haiku-5-5', 'k', { fetch: n.fetch }).generateText({ ...REQ, stable: 'PAGES' });
  assert.deepEqual(n.seen[0].messages[0].content, [{ type: 'text', text: 'PAGES', cache_control: { type: 'ephemeral' } }, { type: 'text', text: 'Hi' }]);
  assert.deepEqual(r.usage, { inputTokens: 910, outputTokens: 5, cacheWriteTokens: 900 });
});
test('OpenAI: a stable part gets its mark, and a request without one is sent like before', async () => {
  const n = net({ id: 'r', object: 'response', status: 'completed', model: 'gpt-6-luna', output: [] }), p = new OpenAiProvider('gpt-6-luna', 'k', { fetch: n.fetch });
  await p.generateText({ ...REQ, stable: 'PAGES' }); await p.generateText(REQ);
  assert.deepEqual(n.seen[0].input[0].content, [{ type: 'input_text', text: 'PAGES', prompt_cache_breakpoint: { mode: 'explicit' } }, { type: 'input_text', text: 'Hi' }]);
  assert.equal(n.seen[1].input, 'Hi'); assert.equal('prompt_cache_options' in n.seen[1], false);
});
test('the highest price is never lower than the real one, and a model without a price is refused before the call', () => {
  assert.ok(maxCostUsd('gpt-6-luna', 3_000, 100) >= costUsd('gpt-6-luna', { inputTokens: 900, outputTokens: 100 }));
  assert.throws(() => maxCostUsd('mystery', 10, 10), /No pricing/);
});

const K: CacheKey = { scope: 'everyone', prompt: 'p@1', model: 'm', knowledge: 'k1', question: 'Can I get a refund?' };
test('cache key: spelling details do not matter, everything else does', () => {
  assert.equal(cacheKey(K), cacheKey({ ...K, question: '  can i get a  REFUND ' }));
  const others: Partial<CacheKey>[] = [{ scope: { customerId: 'a' } }, { scope: { customerId: 'b' } }, { prompt: 'p@2' }, { model: 'n' }, { knowledge: 'k2' }, { question: 'Can I give a refund?' }];
  assert.equal(new Set([K, ...others.map((o) => ({ ...K, ...o }))].map(cacheKey)).size, 7);
});
test('ten equal questions at the same moment make one call; later, the answer is old', async () => {
  let calls = 0, now = 0; const c = new AnswerCache<string>({ ttlMs: 1_000, now: () => now });
  const ask = () => c.get(K, async () => { calls++; await new Promise((r) => setTimeout(r, 5)); return 'yes'; });
  await Promise.all(Array.from({ length: 10 }, ask)); assert.equal(calls, 1);
  now = 999; await ask(); assert.equal(calls, 1);
  now = 1_000; await ask(); assert.equal(calls, 2);
});
test('errors and "not found" are never saved', async () => {
  let calls = 0; const c = new AnswerCache<string>({ ttlMs: 1_000, keep: (v) => v !== 'not_found' });
  await assert.rejects(c.get(K, async () => { calls++; throw new Error('503'); }));
  await c.get(K, async () => { calls++; return 'not_found'; }); await c.get(K, async () => { calls++; return 'yes'; });
  assert.equal(calls, 3);
});

test('rate limit: a burst, then a wait, and every customer has an own bucket', () => {
  let now = 0; const l = new RateLimit({ burst: 2, perMinute: 6, now: () => now });
  assert.deepEqual([l.take('a'), l.take('a'), l.take('a'), l.take('b')], [0, 0, 10, 0]);
  now = 9_999; assert.equal(l.take('a'), 1); now = 10_000; assert.equal(l.take('a'), 0);
});
test('rate limit over HTTP: 429 with Retry-After', async () => {
  const app = express().use(rateLimit(new RateLimit({ burst: 1, perMinute: 1 }), () => 'x')).get('/', (_q, s) => { s.send('ok'); });
  const server = app.listen(0); await new Promise((r) => server.once('listening', r)); const url = `http://localhost:${(server.address() as AddressInfo).port}`;
  try { assert.equal((await fetch(url)).status, 200); const r = await fetch(url); assert.equal(r.status, 429); assert.equal(r.headers.get('retry-after'), '60'); } finally { server.close(); }
});
test('every route that calls a model has the limit, with one bucket for each person', async () => {
  const app = express().use((req, res, next) => { res.locals.who = { userId: req.get('x-test-user') }; next(); }, createApp(answers('openai', () => {}), undefined, () => {}));
  const server = app.listen(0); await new Promise((r) => server.once('listening', r)); const base = `http://localhost:${(server.address() as AddressInfo).port}`;
  const post = async (path: string, user: string) => (await fetch(base + path, { method: 'POST', headers: { 'x-test-user': user } })).status;
  const routes = ['/api/triage', '/api/answer', '/api/chat', '/api/knowledge/ask', '/api/documents', '/api/vision/read', '/api/voice/speak', '/api/voice/transcribe', '/api/scans', '/api/scans/1/ask'];
  try {
    for (let i = 0; i < 2; i++) for (const r of routes) assert.notEqual(await post(r, 'anna'), 429, r);
    for (const r of routes) assert.equal(await post(r, 'anna'), 429, r);
    assert.notEqual(await post('/api/answer', 'ben'), 429);
  } finally { server.close(); }
});
test('the budget counts a picture, also when the text is short', async () => {
  const reserved: number[] = [], ledger = { reserve: async (_c: unknown, _p: string, _m: string, usd: number) => { reserved.push(usd); return 1; }, settle: async () => {} } as unknown as UsageLedger;
  const inner = { ...answers('openai', () => {}), model: 'gpt-6-luna' }, p = new MeteredProvider(inner as AiProvider, ledger, { customerId: 'cus_a', feature: 'vision' } as never);
  await p.generateText(REQ); await p.generateText({ ...REQ, media: [{ type: 'image/png', data: new Uint8Array(1) }] });
  assert.ok(reserved[1]! - reserved[0]! > costUsd('gpt-6-luna', { inputTokens: 10_145, outputTokens: 0 }));
});

const answers = (name: string, f: () => void) => ({ name, model: name, generateText: async () => { f(); return { text: name, finish: 'complete', provider: name, model: name }; } }) as unknown as AiProvider;
test('breaker: after three failures nobody waits any more, then one request tests it', async () => {
  let now = 1, calls = 0, down = true; const changes: boolean[] = [];
  const first = new BreakerProvider(answers('openai', () => { calls++; if (down) throw new ProviderError('timeout', 'openai'); }), { now: () => now, onChange: (o) => changes.push(o) });
  const both = new FallbackProvider(first, answers('claude', () => {}));
  for (let i = 0; i < 6; i++) assert.equal((await both.generateText(REQ)).text, 'claude');
  assert.equal(calls, 3);
  now += 30_000; await both.generateText(REQ); await both.generateText(REQ); assert.equal(calls, 4); // still down: one test, then quiet again
  now += 30_000; down = false; assert.equal((await both.generateText(REQ)).text, 'openai'); assert.equal((await both.generateText(REQ)).text, 'openai');
  assert.deepEqual(changes, [true, false]);
});
test('breaker: our own mistakes do not open it', async () => {
  let calls = 0; const b = new BreakerProvider(answers('openai', () => { calls++; throw new ProviderError('bad_request', 'openai', 400); }));
  for (let i = 0; i < 5; i++) await assert.rejects(b.generateText(REQ)); assert.equal(calls, 5);
});
test('an empty budget is not sent to the second provider, and the customer gets a clear answer', async () => {
  let second = 0; const p = new FallbackProvider(new BreakerProvider(answers('openai', () => { throw new BudgetError('cus_a', 0, 'openai'); })), answers('claude', () => { second++; }));
  await assert.rejects(p.generateText(REQ), BudgetError); assert.equal(second, 0);
  assert.equal(toHttp(new BudgetError('cus_a', 0, 'openai')).status, 429);
});
