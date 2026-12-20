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
    assert.match(body, /event: done\ndata: \{"type":"done","provider":"claude-mock"/);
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
