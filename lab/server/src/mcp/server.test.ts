import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { ingest } from '../rag/ingest.js';
import { WordIndex } from '../rag/retriever.js';
import type { AuditEvent } from '../tools/audit.js';
import { orderTools } from '../tools/orders.js';
import { createSeats } from '../tools/seats.js';
import { defineTool, type Tool } from '../tools/tool.js';
import { findUser, type Who } from '../tools/who.js';
import { createSupportServer } from './server.js';

const pages = await ingest(), help = new WordIndex(pages);
/** The real client and the real server in one process, without a network. */
async function using(who: Who, run: (c: Client, events: AuditEvent[]) => Promise<void>, tools: readonly Tool[] = orderTools, toolMs?: number) {
  const events: AuditEvent[] = [];
  const handler = createMcpHandler(() => createSupportServer({ who, tools, help, pages, audit: (e) => events.push(e), toolMs }));
  const client = new Client({ name: 'test', version: '1.0.0' }, { versionNegotiation: { mode: { pin: '2026-07-28' } } });
  await client.connect(new StreamableHTTPClientTransport(new URL('http://test.local/mcp'), { fetch: (url, init) => handler.fetch(new Request(url, init)) }));
  try { await run(client, events); } finally { await client.close(); await handler.close(); }
}
const anna = findUser('anna')!, cara = findUser('cara')!;
const textOf = (r: Awaited<ReturnType<Client['callTool']>>) => (r.content as { text: string }[]).map((c) => c.text).join('');

test('the list has our tools, with the schema that we wrote in Zod', () => using(anna, async (c) => {
  const { tools } = await c.listTools();
  assert.deepEqual(tools.map((t) => t.name), ['get_order', 'list_orders', 'search_help']);
  assert.equal((tools[0]!.inputSchema.properties as any).order_id.pattern, '^ORD-\\d{4}$');
}));

test('a tool that changes something is not on this server, and it cannot be called', () => using(anna, async (c) => {
  assert.ok(!(await c.listTools()).tools.some((t) => t.name === 'add_seats'));
  await assert.rejects(c.callTool({ name: 'add_seats', arguments: { seats: 2 } }), /add_seats/);
}, [...orderTools, createSeats().addSeats]));

test('a user without the permission does not see the tools', () => using({ ...anna, can: new Set() }, async (c) => {
  assert.deepEqual((await c.listTools()).tools.map((t) => t.name), ['search_help']);
}));

test('every user gets their own orders, and an id in the arguments changes nothing', async () => {
  await using(anna, async (c) => { const r = textOf(await c.callTool({ name: 'list_orders', arguments: { limit: 5, customer_id: 'cus_b' } })); assert.match(r, /ORD-1042/); assert.doesNotMatch(r, /ORD-1040/); });
  await using(cara, async (c) => { assert.match(textOf(await c.callTool({ name: 'get_order', arguments: { order_id: 'ORD-1042' } })), /order_not_found/); });
});

test('a wrong argument is an answer for the model, and it never reaches our tool or our audit log', () => using(anna, async (c, events) => {
  const r = await c.callTool({ name: 'get_order', arguments: { order_id: '1042' } });
  assert.equal(r.isError, true);
  assert.match(textOf(r), /order_id/);
  assert.equal(events.length, 0);
}));

test('an internal error message stays inside', () => using(anna, async (c, events) => {
  const r = await c.callTool({ name: 'broken', arguments: {} });
  assert.equal(r.isError, true);
  assert.equal(textOf(r), '{"error":"failed"}');
  assert.equal(events[0]!.outcome, 'failed');
}, [defineTool({ name: 'broken', description: 'x', needs: 'orders:read', input: z.object({}), async run() { throw new Error('connect ECONNREFUSED db.internal:5432'); } })]));

test('a tool that hangs gives up', () => using(anna, async (c) => {
  assert.equal(textOf(await c.callTool({ name: 'slow', arguments: {} })), '{"error":"timeout"}');
}, [defineTool({ name: 'slow', description: 'x', needs: 'orders:read', input: z.object({}), run: () => new Promise((r) => setTimeout(r, 1500)) })], 50));

test('the search returns data that fits its own schema, with an address that can be opened', () => using(anna, async (c) => {
  await c.listTools(); // now the client knows the schema, and it checks the result
  const { passages } = (await c.callTool({ name: 'search_help', arguments: { question: 'refund for a yearly plan' } })).structuredContent as { passages: { uri: string }[] };
  assert.equal(passages[0]!.uri, 'help://refunds');
  assert.match((await c.readResource({ uri: passages[0]!.uri })).contents.map((x) => ('text' in x ? x.text : '')).join(''), /30 days/);
}));

test('a page that we do not have is an error, also when it looks like a path', () => using(anna, async (c) => {
  assert.equal((await c.listResources()).resources.length, 10);
  for (const uri of ['help://nothing', 'help://..%2F..%2Fserver%2Fpackage.json']) await assert.rejects(c.readResource({ uri }), /not found/i);
}));

test('as a real program: it starts, answers, and only the protocol is on stdout', async () => {
  const client = new Client({ name: 'test', version: '1.0.0' }), errors: Error[] = [];
  client.onerror = (e) => errors.push(e);
  await client.connect(new StdioClientTransport({ command: process.execPath, args: ['--import', 'tsx', fileURLToPath(new URL('stdio.ts', import.meta.url))], env: { SUPPORT_USER: 'cara' }, stderr: 'ignore' }), { timeout: 60_000 });
  try { assert.match(textOf(await client.callTool({ name: 'list_orders', arguments: { limit: 3 } })), /ORD-1040/); assert.deepEqual(errors, []); } finally { await client.close(); }
});
