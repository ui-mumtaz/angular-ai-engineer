import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import { InMemorySpanExporter, SimpleSpanProcessor } from '@opentelemetry/sdk-trace';
import express from 'express';
import type { AiProvider, ModelEvent } from '../ai/contract.js';
import { OpenAiProvider } from '../ai/openai.provider.js';
import { ProviderError } from '../ai/provider-error.js';
import { createApp } from '../http/app.js';
import { Health } from './health.js';
import { observeRequests } from './http.js';
import { logEvent, type LogFields } from './log.js';
import { stopCleanly } from './stop.js';
import { startTelemetry } from './telemetry.js';
import { TracedProvider, tracedFetch } from './traced.provider.js';

const spans = new InMemorySpanExporter(), lines: string[] = [];
let telemetry: ReturnType<typeof startTelemetry>;
before(() => { telemetry = startTelemetry({ service: 'test', version: '1', processors: [new SimpleSpanProcessor({ exporter: spans })] }); });
beforeEach(() => { spans.reset(); lines.length = 0; });
after(() => telemetry.stop());

const SECRET = 'my card number is 4242';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const url = (s: Server) => `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
const serve = async (provider: AiProvider, health = new Health()) => {
  const app = express().use(health.routes()).use(observeRequests((l) => lines.push(l))).use(createApp(new TracedProvider(provider), undefined, () => {}));
  const s = app.listen(0, '127.0.0.1'); await new Promise((r) => s.once('listening', r)); return s;
};
const post = (base: string, path: string, body: object, signal?: AbortSignal) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
const answer = (status = 200) => async () => (status === 200
  ? Response.json({ id: 'r', object: 'response', status: 'completed', model: 'gpt-6-luna', output: [{ type: 'message', content: [{ type: 'output_text', text: `Answer: ${SECRET}` }] }], usage: { input_tokens: 10, output_tokens: 5 } })
  : Response.json({ error: { message: SECRET } }, { status, headers: { 'retry-after-ms': '1' } }));
const slow = (pieces: number, ms: number) => ({ name: 'openai', model: 'm', async *streamText(): AsyncIterable<ModelEvent> { for (let i = 0; i < pieces; i++) { await wait(ms); yield { type: 'delta', text: 'x' }; } yield { type: 'done', provider: 'openai', model: 'm', finish: 'complete' }; } }) as unknown as AiProvider;
const CHAT = { messages: [{ role: 'user', content: 'Hi' }] };

test('one request is one tree: route, model call, and every attempt of the SDK', async () => {
  let n = 0; const s = await serve(new OpenAiProvider('gpt-6-luna', 'k', { fetch: tracedFetch((async () => (++n === 1 ? answer(429)() : answer()())) as unknown as typeof fetch) }));
  try { await post(url(s), '/api/answer', { question: 'Hi' }); } finally { s.close(); }
  await wait(10); const all = spans.getFinishedSpans(), root = all.find((x) => x.name === 'POST /api/answer')!, chat = all.find((x) => x.name === 'chat gpt-6-luna')!, tries = all.filter((x) => x.name === 'POST api.openai.com');
  assert.equal(chat.parentSpanContext?.spanId, root.spanContext().spanId);
  assert.deepEqual(tries.map((t) => [t.parentSpanContext?.spanId, t.attributes['http.response.status_code']]), [[chat.spanContext().spanId, 429], [chat.spanContext().spanId, 200]]);
  assert.equal(chat.attributes['gen_ai.usage.output_tokens'], 5);
  assert.equal(JSON.parse(lines[0]!).traceId, root.spanContext().traceId); // from the log line to the trace
});
test('no question, no answer, and no error text in any log line or span', async () => {
  const printed: string[] = [], log = console.log, error = console.error; console.log = console.error = (...a: unknown[]) => { printed.push(a.join(' ')); };
  try {
    for (const status of [200, 400, 500]) {
      const s = await serve(new OpenAiProvider('gpt-6-luna', 'k', { fetch: tracedFetch(answer(status) as unknown as typeof fetch) }));
      await post(url(s), '/api/answer', { question: SECRET }); await post(url(s), `/api/${encodeURIComponent(SECRET)}`, {}); s.close();
    }
    await wait(10);
  } finally { console.log = log; console.error = error; }
  const everything = [...lines, ...printed, ...spans.getFinishedSpans().map((x) => JSON.stringify([x.name, x.attributes, x.events, x.status]))].join('\n');
  assert.ok(spans.getFinishedSpans().length > 10); assert.doesNotMatch(everything, /4242|card/);
});
test('an unknown address gets one name, not its own', async () => {
  const s = await serve(slow(1, 1)); try { await fetch(`${url(s)}/wp-login.php?user=anna`); } finally { s.close(); }
  await wait(10); assert.equal(JSON.parse(lines[0]!).route, 'unmatched');
});
test('a browser that leaves the stream is visible, and is not counted as a finished answer', async () => {
  const s = await serve(slow(50, 10)), c = new AbortController();
  try { const r = await post(url(s), '/api/chat', CHAT, c.signal); await r.body!.getReader().read(); c.abort(); await wait(100); } finally { s.close(); }
  assert.equal(JSON.parse(lines[0]!).event, 'request_left');
  assert.equal(spans.getFinishedSpans().find((x) => x.name === 'chat m')!.attributes['error.type'], 'aborted');
});
test('behind a proxy, two customers are two customers; without one, nobody can invent an address', async () => {
  const log = console.log; console.log = () => {};
  try {
    for (const [hops, expected] of [[1, 200], [0, 429]] as const) {
      const s = express().set('trust proxy', hops).use(createApp(slow(1, 1), undefined, () => {})).listen(0, '127.0.0.1'); await new Promise((r) => s.once('listening', r));
      const ask = async (from: string) => (await fetch(`${url(s)}/api/chat`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': from }, body: JSON.stringify(CHAT) })).status;
      for (let i = 0; i < 20; i++) await ask('203.0.113.1');
      assert.equal(await ask('203.0.113.2'), expected); s.close();
    }
  } finally { console.log = log; }
});
test('the log drops every field that is not on the list', () => {
  const out: string[] = []; logEvent('info', 'x', { status: 200, question: SECRET, route: 'r'.repeat(500) } as LogFields, (l) => out.push(l));
  const o = JSON.parse(out[0]!); assert.equal('question' in o, false); assert.equal(o.route.length, 100);
});

test('alive and ready are two questions', async () => {
  let down = false; const h = new Health({ database: async () => { if (down) throw new Error('10.0.0.7 refused'); } }), s = await serve(slow(1, 1), h), status = async (p: string) => (await fetch(url(s) + p)).status;
  try {
    assert.deepEqual([await status('/livez'), await status('/readyz')], [200, 200]);
    down = true; assert.deepEqual([await status('/livez'), await status('/readyz')], [200, 503]);
    assert.doesNotMatch(await (await fetch(`${url(s)}/readyz`)).text(), /10\.0/);
    down = false; assert.equal(await status('/readyz'), 200);
    assert.equal(lines.length, 0); // no noise in the log
  } finally { s.close(); }
});
test('a check that hangs is a no, and not a request that never ends', async () => {
  assert.deepEqual(await new Health({ database: () => new Promise(() => {}) }, 20).ready(), { ok: false, checks: { database: 'failed' } });
});
test('stop: the running answer gets its end, new connections are refused, and the last steps run once', async () => {
  const h = new Health(), s = await serve(slow(10, 20), h); let steps = 0;
  const stop = stopCleanly(s, h, [async () => { throw new Error('flush failed'); }, async () => { steps++; }], { noticeMs: 30, maxMs: 2_000 });
  const base = url(s), r = await post(base, '/api/chat', CHAT), body = r.text(), t = performance.now();
  const stopped = Promise.all([stop('SIGTERM'), stop('SIGTERM')]);
  assert.equal((await fetch(`${base}/readyz`)).status, 503); // still answering, but asking for no more work
  assert.match(await body, /event: done/); await stopped;
  assert.equal(steps, 1); assert.ok(performance.now() - t < 1_500, 'an idle line must not hold us'); await assert.rejects(fetch(`${base}/livez`));
});
test('stop: an answer that takes too long is cut before the platform does it', async () => {
  const h = new Health(), s = await serve(slow(1_000, 20), h), r = await post(url(s), '/api/chat', CHAT), body = r.text().then(() => 'complete', () => 'cut'), t = performance.now();
  await stopCleanly(s, h, [], { noticeMs: 0, maxMs: 100 })('SIGTERM');
  assert.equal(await body, 'cut'); assert.ok(performance.now() - t < 1_500);
});
test('traces arrive at a collector, also the ones from the last second', async () => {
  const got: string[] = [], collector = createServer((q, s) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { got.push(`${q.url} ${b}`); s.end('{}'); }); }).listen(0, '127.0.0.1'); await new Promise((r) => collector.once('listening', r));
  await telemetry.stop(); const t = startTelemetry({ service: 'desk', version: '7', tracesTo: url(collector) });
  try { const p = new TracedProvider(new OpenAiProvider('gpt-6-luna', 'k', { fetch: answer() as unknown as typeof fetch })); await p.generateText({ instructions: '', input: SECRET, maxOutputTokens: 5 }); await t.stop(); }
  finally { collector.close(); }
  assert.equal(got.length, 1); assert.match(got[0]!, /^\/v1\/traces /); assert.match(got[0]!, /chat gpt-6-luna/); assert.doesNotMatch(got[0]!, /4242/);
});

test('tools still work through the tracing, and a provider without tools says so', async () => {
  const turn = { text: '', finish: 'complete', provider: 'openai', model: 'm', calls: [], items: [] };
  const base = { name: 'openai', model: 'm' }, req = { instructions: 'i', messages: [], steps: [], tools: [], maxOutputTokens: 10 };
  assert.equal(await new TracedProvider({ ...base, toolTurn: async () => turn } as never).toolTurn(req as never), turn);
  assert.throws(() => new TracedProvider(base as never).toolTurn(req as never), /has no tools/);
});
