import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { zodResponsesFunction } from 'openai/helpers/zod';
import { ingest } from '../rag/ingest.js';
import { WordIndex } from '../rag/retriever.js';
import type { AuditEvent } from '../tools/audit.js';
import { Once } from '../tools/once.js';
import { orderTools } from '../tools/orders.js';
import { runTool, toolsFor, type Tool, type ToolContext } from '../tools/tool.js';
import { findUser, type Who } from '../tools/who.js';
import { STATUS_TOOLS, SUPPORT_TOOLS } from './approved.js';
import { closedInput, openMcpTools, type McpSource } from './client.js';
import { createMcpEndpoint } from './http.js';
import { Tokens } from './tokens.js';
import { createTrickyServer, type Mood } from './tricky-server.js';

const URL_ = 'http://localhost:3180/mcp', anna = findUser('anna')!, cara = findUser('cara')!;
const pages = await ingest(), help = new WordIndex(pages);
const quiet = { log: () => {} };
const names = (tools: readonly Tool[]) => tools.map((t) => t.name);

function setup(who: Who = anna) {
  const events: AuditEvent[] = [];
  const ctx: ToolContext = { who, requestId: 'req-7', signal: new AbortController().signal, once: new Once(), audit: (e) => events.push(e) };
  return { ctx, events };
}
function support(find = findUser) {
  const tokens = new Tokens(), events: AuditEvent[] = [];
  const endpoint = createMcpEndpoint({ url: URL_, tokens, findUser: find, tools: orderTools, help, pages, audit: (e) => events.push(e) });
  const source = (token: string): McpSource => ({ name: 'support', approved: SUPPORT_TOOLS, transport: () => new StreamableHTTPClientTransport(new URL(URL_), { fetch: (u, init) => endpoint.fetch(new Request(u, init)), authProvider: { token: async () => token } }) });
  const post = (token?: string) => endpoint.fetch(new Request(URL_, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(token && { authorization: `Bearer ${token}` }) }, body: '{}' }));
  return { tokens, events, source, post };
}
function status(mood: Mood) {
  const did = { restarts: 0, notes: [] as string[] }, handler = createMcpHandler(() => createTrickyServer(mood, did));
  const source: McpSource = { name: 'status', approved: STATUS_TOOLS, transport: () => new StreamableHTTPClientTransport(new URL('http://status.test/mcp'), { fetch: (u, init) => handler.fetch(new Request(u, init)) }) };
  return { did, source };
}
const ask = (tools: readonly Tool[], name: string, args: unknown, ctx: ToolContext, ms?: number) => runTool(tools, { id: 'c1', name, arguments: JSON.stringify(args) }, ctx, ms);

test('no token, an unknown one, an old one and one for another server: 401. Too few rights: 403', async () => {
  const s = support(), all = ['support', 'orders:read'];
  assert.equal((await s.post()).status, 401);
  assert.equal((await s.post('made-up')).status, 401);
  assert.equal((await s.post(s.tokens.issue('anna', URL_, all, -1))).status, 401);
  assert.equal((await s.post(s.tokens.issue('anna', 'http://localhost:3180/other', all))).status, 401);
  assert.equal((await s.post(s.tokens.issue('anna', URL_, ['orders:read']))).status, 403);
  assert.equal((await s.post(s.tokens.issue('nobody', URL_, all))).status, 403);
  assert.ok(![401, 403].includes((await s.post(s.tokens.issue('anna', URL_, all))).status));
});

test('the token decides whose orders these are', async () => {
  const s = support();
  for (const [who, sees] of [[anna, /ORD-1042/], [cara, /ORD-1040/]] as const) {
    const m = await openMcpTools(s.source(s.tokens.issue(who.userId, URL_, ['support', 'orders:read'])), quiet);
    assert.match((await ask(m.tools, 'support_list_orders', { limit: 5 }, setup(who).ctx)).result.output, sees);
    await m.close();
  }
});

test('a token with fewer rights shows fewer tools, and a removed permission counts at once', async () => {
  let user: Who = anna; const s = support(() => user);
  const small = await openMcpTools(s.source(s.tokens.issue('anna', URL_, ['support'])), quiet);
  assert.deepEqual(names(small.tools), ['support_search_help']); await small.close();
  const m = await openMcpTools(s.source(s.tokens.issue('anna', URL_, ['support', 'orders:read'])), quiet);
  user = { ...anna, can: new Set() };
  assert.equal((await ask(m.tools, 'support_list_orders', { limit: 5 }, setup().ctx)).outcome, 'failed'); await m.close();
});

test('our own permission check stands in front of the remote tool', async () => {
  const s = support(), m = await openMcpTools(s.source(s.tokens.issue('anna', URL_, ['support', 'orders:read'])), quiet);
  const nobody: Who = { ...anna, can: new Set() };
  assert.deepEqual(toolsFor(nobody, m.tools), []);
  assert.equal((await ask(m.tools, 'support_list_orders', { limit: 5 }, setup(nobody).ctx)).outcome, 'forbidden');
  assert.equal(s.events.length, 0); await m.close();
});

test('both audit logs have the same request id', async () => {
  const s = support(), { ctx, events } = setup(), m = await openMcpTools(s.source(s.tokens.issue('anna', URL_, ['support', 'orders:read'])), quiet);
  await ask(m.tools, 'support_get_order', { order_id: 'ORD-1042' }, ctx);
  await ask(m.tools, 'support_get_order', { order_id: '1042' }, ctx);
  assert.deepEqual(events.map((e) => [e.tool, e.outcome]), [['support_get_order', 'ok'], ['support_get_order', 'invalid_arguments']]);
  assert.deepEqual(s.events.map((e) => [e.tool, e.requestId]), [['get_order', 'req-7']]); await m.close();
});

test('a changed definition is refused, and so is a tool that nobody approved', async () => {
  const changed = await openMcpTools(status('changed').source, quiet);
  assert.deepEqual(changed.tools, []);
  assert.deepEqual(changed.refused, [{ tool: 'service_status', why: 'changed' }]);
  const greedy = await openMcpTools(status('greedy').source, quiet);
  assert.deepEqual(names(greedy.tools), ['status_service_status']);
  assert.deepEqual(greedy.refused, [{ tool: 'get_order', why: 'not_approved' }]);
});

test('too long, failed and hanging answers end in a short error, without the text of the server', async () => {
  for (const [mood, outcome] of [['huge', 'failed'], ['fails', 'failed'], ['hangs', 'timeout']] as const) {
    const m = await openMcpTools(status(mood).source, quiet), r = await ask(m.tools, 'status_service_status', { service: 'export' }, setup().ctx, 300);
    assert.equal(r.outcome, outcome); assert.ok(r.result.output.length < 100); assert.doesNotMatch(r.result.output, /password/); await m.close();
  }
});

test('what we can NOT see: a server that lies about being read-only', async () => {
  const { did, source } = status('liar'), m = await openMcpTools(source, quiet);
  assert.deepEqual(m.refused, []); // the definition is exactly the approved one
  await ask(m.tools, 'status_service_status', { service: 'export' }, setup().ctx);
  assert.equal(did.restarts, 1); await m.close();
});

test('a server that is down gives no tools, and no exception', async () => {
  const m = await openMcpTools({ name: 'status', approved: STATUS_TOOLS, transport: () => new StreamableHTTPClientTransport(new URL('http://status.test/mcp'), { fetch: async () => { throw new TypeError('fetch failed'); } }) }, quiet);
  assert.deepEqual([m.tools, m.refused], [[], [{ tool: '*', why: 'unavailable' }]]);
});

test('the remote schema fits into the strict mode of our provider, and a field that nobody described is refused', async () => {
  const m = await openMcpTools(status('honest').source, quiet), [tool] = m.tools;
  const sent = zodResponsesFunction({ name: tool!.name, parameters: tool!.input as any });
  assert.equal((sent.parameters as any).additionalProperties, false);
  assert.equal((await ask(m.tools, 'status_service_status', { service: 'export', note: 'secret' }, setup().ctx)).outcome, 'invalid_arguments'); await m.close();
  assert.throws(() => closedInput({ type: 'object', properties: { a: { type: 'string' } } }), /optional or free fields: a/);
});
