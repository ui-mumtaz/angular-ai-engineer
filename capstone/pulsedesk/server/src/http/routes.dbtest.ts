/** The doors. This test walks through the real list of routes, so a new route is tested the moment it exists. Run: npm run test:db */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type pg from 'pg';
import { DEMO_USERS } from '../../db/seed/demo-accounts.js';
import { Browser, freshDatabase, ScriptedModel, startDesk } from '../testing/parts.js';
import { RateLimit } from '../usage/rate-limit.js';

let pool: pg.Pool, drop: () => Promise<void>, d: Awaited<ReturnType<typeof startDesk>>;
const people: Record<string, Browser> = {};
before(async () => {
  ({ pool, drop } = await freshDatabase('test_routes')); d = await startDesk(pool, [new ScriptedModel()], { limit: new RateLimit({ burst: 500, perMinute: 500 }) });
  await Promise.all(DEMO_USERS.map(async (u) => { people[u.id] = await d.as(u.id); }));
});
after(async () => { await d.stop(); await drop(); });
const address = (path: string) => path.replace(':id', '00000000-0000-4000-8000-000000000000');

test('without a sign-in, only two addresses answer', async () => {
  const open: string[] = [];
  for (const r of d.routes) { const { status } = await d.browser().send(r.method, address(r.path), r.method === 'GET' ? undefined : {}); if (status !== 401) open.push(`${r.method} ${r.path}`); }
  assert.deepEqual(open.sort(), ['POST /api/sign-in', 'POST /api/sign-out']);
});
test('every person gets a 403 exactly where a permission is missing', async () => {
  for (const u of DEMO_USERS) for (const r of d.routes.filter((x) => !['public', 'signed-in'].includes(x.needs))) {
    if (r.path === '/api/mcp-tokens' && r.method === 'DELETE') continue;
    const { status } = await people[u.id]!.send(r.method, address(r.path), r.method === 'GET' ? undefined : r.file ? new Uint8Array([1]) : { nonsense: true });
    assert.equal(status === 403, !u.can.includes(r.needs), `${u.id} ${r.method} ${r.path}: ${status}`);
  }
});
test('another website can not send anything with our cookie', async () => {
  for (const r of d.routes.filter((x) => x.method !== 'GET')) for (const site of ['cross-site', 'same-site', 'none']) {
    const b = new Browser(d.base, { 'sec-fetch-site': site }); b.cookie = people.anna!.cookie;
    assert.equal((await b.send(r.method, address(r.path), {})).body.code, 'other_site');
  }
});
test('Cara can not open anything of Alder Studio, and both answers look the same', async () => {
  for (const [mine, nothing] of [['/api/orders/ORD-1042', '/api/orders/ORD-9999']] as const) {
    const a = await people.cara!.send('GET', mine), b = await people.cara!.send('GET', nothing);
    assert.deepEqual([a.status, a.body], [404, b.body]);
  }
});
test('the headers of every answer, and no internal words in an error', async () => {
  const r = await people.anna!.send('POST', '/api/tickets', { text: 5 });
  assert.equal(r.status, 400); assert.match(r.headers.get('content-security-policy')!, /script-src 'self'/); assert.equal(r.headers.get('x-powered-by'), null); assert.match(r.headers.get('x-request-id')!, /^[0-9a-f-]{36}$/); assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal((await people.anna!.send('GET', '/api/nothing')).status, 404); assert.equal((await d.browser().send('GET', '/api/nothing')).status, 401);
});
test('MCP: a token of today reads the orders of its owner, and nothing else works', async () => {
  const { body } = await people.anna!.send('POST', '/api/mcp-tokens', {}), at = new URL('/mcp', d.base);
  const connect = async (token: string) => { const c = new Client({ name: 'test', version: '1' }); await c.connect(new StreamableHTTPClientTransport(at, { requestInit: { headers: { authorization: `Bearer ${token}` } } })); return c; };
  const c = await connect(body.token), names = (await c.listTools()).tools.map((t) => t.name).sort();
  assert.deepEqual(names, ['get_order', 'list_orders', 'search_help']);
  const out = JSON.stringify(await c.callTool({ name: 'list_orders', arguments: { limit: 5 } })); assert.match(out, /ORD-1042/); assert.doesNotMatch(out, /ORD-104[01]/);
  await c.close();
  await assert.rejects(connect('wrong')); assert.equal((await people.ben!.send('POST', '/api/mcp-tokens', {})).status, 403);
  await people.anna!.send('DELETE', '/api/mcp-tokens'); await assert.rejects(connect(body.token));
});
test('a signed-out cookie is worth nothing, also as a copy', async () => {
  const b = await d.as('ben'), copy = b.cookie; await b.send('POST', '/api/sign-out'); b.cookie = copy;
  assert.equal((await b.send('GET', '/api/me')).status, 401);
});
