import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { MockClaudeProvider } from '../ai/mock-claude.provider.js';
import { MOCK_TRIAGE } from '../triage/triage.schema.js';
import { createApp } from './app.js';

async function withServer(fn: (base: string) => Promise<void>) {
  const server = createApp(new MockClaudeProvider(MOCK_TRIAGE)).listen(0);
  await new Promise((r) => server.once('listening', r));
  try { await fn(`http://localhost:${(server.address() as AddressInfo).port}`); }
  finally { server.close(); }
}

test('POST /api/chat streams normalized SSE events', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
    });
    assert.equal(res.headers.get('content-type'), 'text/event-stream');
    const body = await res.text();
    assert.match(body, /event: delta/);
    assert.match(body, /event: done\ndata: \{"type":"done","finish":"complete"\}\n\n$/); // no model name, no usage: those stay in our log
  });
});

test('POST /api/triage rejects a malformed body with 400', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/triage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket: 1 }),
    });
    assert.equal(res.status, 400);
  });
});

test('GET /api/health reports configuration without leaking the key, and tags the request', async () => {
  const { describeConfig, loadConfig } = await import('../config.js');
  const FAKE = 'test-key-DO-NOT-USE-456';
  const lines: string[] = [];
  const server = createApp(new MockClaudeProvider(MOCK_TRIAGE), describeConfig(loadConfig({ OPENAI_API_KEY: FAKE })), (l) => lines.push(l)).listen(0);
  await new Promise((r) => server.once('listening', r));
  try {
    const res = await fetch(`http://localhost:${(server.address() as AddressInfo).port}/api/health`);
    const text = await res.text();
    assert.equal(res.status, 200);
    assert.ok(!text.includes(FAKE), 'health must never contain a key');
    assert.equal(JSON.parse(text).config.openai.key, 'set');
    assert.equal(res.headers.get('x-powered-by'), null);
    const id = res.headers.get('x-request-id');
    assert.match(id ?? '', /^[0-9a-f]{8}$/);
    await new Promise((r) => setTimeout(r, 20));
    assert.ok(lines.some((l) => l.includes(`id=${id}`) && l.includes('GET /api/health status=200')));
  } finally { server.close(); }
});
