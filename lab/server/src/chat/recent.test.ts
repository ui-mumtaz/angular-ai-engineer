import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import type { ChatMessage } from '../ai/contract.js';
import { OpenAiProvider } from '../ai/openai.provider.js';
import { createApp } from '../http/app.js';
import { recent } from './recent.js';

const talk = (n: number, size = 10): ChatMessage[] => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: String(i).padEnd(size, '.') }));

test('recent: keeps everything that fits, and says when it does not', () => {
  assert.deepEqual(recent(talk(5), 50), { messages: talk(5), trimmed: false });
  const r = recent(talk(5), 49);
  assert.deepEqual(r.messages, talk(5).slice(2)); // message 1 fits, but it's an answer without its question
  assert.equal(r.trimmed, true);
});
test('recent: the last question stays, even when it is too long alone', () => {
  assert.deepEqual(recent(talk(3, 100), 50), { messages: talk(3, 100).slice(2), trimmed: true });
});

async function post(messages: ChatMessage[]) {
  let sent: { input: unknown[] } | undefined;
  const wire = [{ type: 'response.output_text.delta', delta: 'Hi' }, { type: 'response.completed', response: { model: 'o', status: 'completed', output: [] } }].map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
  const f = (async (_u: unknown, init: RequestInit) => { sent = JSON.parse(String(init.body)); return new Response(wire, { headers: { 'content-type': 'text/event-stream' } }); }) as unknown as typeof fetch;
  const s = createApp(new OpenAiProvider('o', 'test-key', { fetch: f, maxRetries: 0 }), undefined, () => {}).listen(0);
  await new Promise((r) => s.once('listening', r));
  try {
    const res = await fetch(`http://localhost:${(s.address() as AddressInfo).port}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }) });
    return { status: res.status, body: await res.text(), sent: sent?.input.length };
  } finally { s.closeAllConnections(); s.close(); }
}
test('http: a long conversation goes on, and the browser learns that it was trimmed', async () => {
  const short = await post(talk(39));
  assert.equal(short.status, 200); assert.equal(short.sent, 39); assert.doesNotMatch(short.body, /trimmed/);
  const long = await post(talk(39, 4000));
  assert.equal(long.status, 200); assert.equal(long.sent, 5); assert.match(long.body, /"finish":"complete","trimmed":true/);
});
test('http: a question over 4000 characters, or no question at the end, is still refused', async () => {
  assert.equal((await post([{ role: 'user', content: 'x'.repeat(4001) }])).status, 400);
  assert.equal((await post(talk(2))).status, 400);
});
