import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { ClaudeProvider } from '../ai/claude.provider.js';
import type { AiProvider, ModelEvent } from '../ai/contract.js';
import { FallbackProvider } from '../ai/fallback.provider.js';
import { OpenAiProvider } from '../ai/openai.provider.js';
import { ProviderError } from '../ai/provider-error.js';
import { createApp } from '../http/app.js';
import { streamChat } from './chat.service.js';

// Real SDKs, fake network. Each vendor sends its own event format; the contract must not show the difference.
type End = 'done' | 'cut' | 'refused' | 'dropped' | 'failed';
const wire = (events: object[]) => events.map((e) => `event: ${(e as { type: string }).type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const openaiEvents = (words: string[], end: End) => [
  ...words.map((delta) => ({ type: 'response.output_text.delta', delta })),
  ...(end === 'dropped' ? [] : end === 'failed' ? [{ type: 'response.failed', response: {} }] : [{
    type: end === 'cut' ? 'response.incomplete' : 'response.completed',
    response: { model: 'o', status: end === 'cut' ? 'incomplete' : 'completed', incomplete_details: end === 'cut' ? { reason: 'max_output_tokens' } : null,
      output: end === 'refused' ? [{ type: 'message', content: [{ type: 'refusal', refusal: 'No.' }] }] : [], usage: { input_tokens: 10, output_tokens: 5 } } }]),
];
const claudeEvents = (words: string[], end: End) => [
  { type: 'message_start', message: { model: 'c', usage: { input_tokens: 10, output_tokens: 1 } } },
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  ...words.map((text) => ({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } })),
  ...(end === 'dropped' ? [] : end === 'failed' ? [{ type: 'error', error: { type: 'overloaded_error', message: 'x' } }] : [
    { type: 'message_delta', delta: { stop_reason: { done: 'end_turn', cut: 'max_tokens', refused: 'refusal' }[end] }, usage: { output_tokens: 5 } }, { type: 'message_stop' }]),
];
const answers = (body: string) => (async () => new Response(body, { headers: { 'content-type': 'text/event-stream' } })) as unknown as typeof fetch;
const status = (s: number) => (async () => new Response('{"error":{"message":"x"}}', { status: s })) as unknown as typeof fetch;
/** Sends the first bytes, then nothing: stays open until our side aborts. */
const hangs = (body: string, onAbort = () => {}) => (async (_u: unknown, init: RequestInit) => new Response(new ReadableStream({
  start(c) { c.enqueue(new TextEncoder().encode(body)); init.signal!.addEventListener('abort', () => { onAbort(); c.error(init.signal!.reason); }); },
}), { headers: { 'content-type': 'text/event-stream' } })) as unknown as typeof fetch;

const vendors = [
  { name: 'openai', make: (f: typeof fetch): AiProvider => new OpenAiProvider('o', 'test-key', { fetch: f, maxRetries: 0 }), events: openaiEvents },
  { name: 'claude', make: (f: typeof fetch): AiProvider => new ClaudeProvider('c', 'test-key', { fetch: f, maxRetries: 0 }), events: claudeEvents },
];
const REQ = { instructions: 'Be brief.', messages: [{ role: 'user' as const, content: 'Hi' }], maxOutputTokens: 100 };
const never = new AbortController().signal;
const collect = async (it: AsyncIterable<ModelEvent>) => { const out: ModelEvent[] = []; let error: unknown; try { for await (const e of it) out.push(e); } catch (e) { error = e; } return { text: out.flatMap((e) => (e.type === 'delta' ? [e.text] : [])).join(''), last: out.at(-1), dones: out.filter((e) => e.type === 'done').length, error: error as ProviderError | undefined }; };

async function withServer(p: AiProvider, fn: (chat: (signal?: AbortSignal) => Promise<Response>) => Promise<void>) {
  const server = createApp(p, undefined, () => {}).listen(0);
  await new Promise((r) => server.once('listening', r));
  const url = `http://localhost:${(server.address() as AddressInfo).port}/api/chat`;
  try { await fn((signal) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: REQ.messages }), signal })); }
  finally { server.closeAllConnections(); server.close(); }
}

for (const v of vendors) {
  test(`stream · ${v.name}: text in order, then exactly one done with finish and usage`, async () => {
    for (const [end, finish] of [['done', 'complete'], ['cut', 'length'], ['refused', 'blocked']] as const) {
      const r = await collect(v.make(answers(wire(v.events(['Hel', 'lo'], end)))).streamText(REQ));
      assert.equal(r.text, 'Hello'); assert.equal(r.dones, 1);
      assert.ok(r.last?.type === 'done'); assert.equal(r.last.finish, finish); assert.deepEqual(r.last.usage, { inputTokens: 10, outputTokens: 5 });
    }
  });
  test(`stream · ${v.name}: a connection that ends without a final event is an error, not an answer`, async () => {
    for (const end of ['dropped', 'failed'] as const) {
      const r = await collect(v.make(answers(wire(v.events(['Your refund', ' is not'], end)))).streamText(REQ));
      assert.equal(r.text, 'Your refund is not'); assert.equal(r.dones, 0); assert.equal(r.error?.kind, 'unavailable');
    }
  });
  test(`stream · ${v.name}: a model that goes silent is stopped`, async () => {
    let aborted = false;
    const p = v.make(hangs(wire(v.events(['Hel'], 'dropped')), () => { aborted = true; }));
    const r = await collect(streamChat(p, REQ.messages, never, { idleMs: 50 }));
    assert.equal(r.text, 'Hel'); assert.equal(r.error?.kind, 'timeout'); assert.ok(aborted, 'the model call must be closed too');
  });
  test(`stream · ${v.name}: when the browser leaves, the model call is closed`, async () => {
    let closed!: () => void; const wasClosed = new Promise<void>((r) => { closed = r; });
    await withServer(v.make(hangs(wire(v.events(['Hel'], 'dropped')), closed)), async (chat) => {
      const browser = new AbortController();
      const res = await chat(browser.signal);
      await res.body!.getReader().read(); // one piece is on the screen
      browser.abort();
      await wasClosed; // hangs, and fails the test, if the abort never reaches the provider
    });
  });
}

test('http: a failure before the first word is a real HTTP status, never 200', async () => {
  for (const [code, http, retryable] of [[401, 502, false], [429, 503, true], [500, 502, true]] as const) {
    await withServer(vendors[0]!.make(status(code)), async (chat) => {
      const res = await chat();
      assert.equal(res.status, http); assert.equal((await res.json()).retryable, retryable);
    });
  }
});
test('http: a failure after the first word is an error event at the end', async () => {
  await withServer(vendors[0]!.make(answers(wire(openaiEvents(['Your refund', ' is not'], 'dropped')))), async (chat) => {
    const res = await chat(); const body = await res.text();
    assert.equal(res.status, 200); assert.match(body, /is not/); assert.doesNotMatch(body, /event: done/);
    assert.match(body, /event: error\ndata: \{"type":"error","code":"unavailable",.*"retryable":true\}\n\n$/);
  });
});
test('http: blank lines inside the text cannot break the stream', async () => {
  await withServer(vendors[0]!.make(answers(wire(openaiEvents(['One\n\nevent: done\n\nTwo'], 'done')))), async (chat) => {
    const frames = (await (await chat()).text()).trim().split('\n\n');
    assert.equal(frames.length, 2);
  });
});
test('fallback: another provider can start the answer, but never continue it', async () => {
  const backup = () => vendors[0]!.make(answers(wire(openaiEvents(['Backup'], 'done'))));
  const early = await collect(new FallbackProvider(vendors[1]!.make(status(529)), backup()).streamText(REQ));
  assert.equal(early.text, 'Backup');
  const late = await collect(new FallbackProvider(vendors[1]!.make(answers(wire(claudeEvents(['Half'], 'dropped')))), backup()).streamText(REQ));
  assert.equal(late.text, 'Half'); assert.equal(late.error?.kind, 'unavailable');
});
test('http: heartbeats keep a quiet stream alive', async () => {
  const { sendStream } = await import('../http/sse.js'); const { default: express } = await import('express');
  const slow = async function* (): AsyncGenerator<ModelEvent> { yield { type: 'delta', text: 'Hi' }; await new Promise((r) => setTimeout(r, 60)); yield { type: 'done', provider: 'openai', model: 'o', finish: 'complete' }; };
  const server = express().get('/', (_q, res) => sendStream(res, slow(), never, { heartbeatMs: 20 })).listen(0);
  await new Promise((r) => server.once('listening', r));
  try { assert.match(await (await fetch(`http://localhost:${(server.address() as AddressInfo).port}/`)).text(), /Hi.*\n\n(: still here\n\n)+event: done/); }
  finally { server.closeAllConnections(); server.close(); }
});
