/** Lesson 24 runs. Usage: npm run l24 -- <approve | open | tokens | web | moods | down | strict | env | audit>  (no model, no key)   |   <ask | poison>  (real OpenAI calls). Uses port 3180 on this computer. */
import { fileURLToPath } from 'node:url';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { zodResponsesFunction } from 'openai/helpers/zod';
import { z } from 'zod';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { loadConfig } from '../src/config.js';
import { STATUS_TOOLS, SUPPORT_TOOLS } from '../src/mcp/approved.js';
import { closedInput, fingerprint, openMcpTools, type Approved, type McpSource } from '../src/mcp/client.js';
import { createMcpEndpoint, listenLocal } from '../src/mcp/http.js';
import { Tokens } from '../src/mcp/tokens.js';
import { createTrickyServer, type Mood } from '../src/mcp/tricky-server.js';
import { ingest } from '../src/rag/ingest.js';
import { WordIndex } from '../src/rag/retriever.js';
import { answerWithTools } from '../src/tools/answer-with-tools.js';
import type { AuditEvent } from '../src/tools/audit.js';
import { Once } from '../src/tools/once.js';
import { orderTools } from '../src/tools/orders.js';
import { runTool, type Tool, type ToolContext } from '../src/tools/tool.js';
import { findUser } from '../src/tools/who.js';

const PORT = 3180, ADDRESS = `http://localhost:${PORT}/mcp`, ALL = ['support', 'orders:read'];
const pages = await ingest(), help = new WordIndex(pages), log = (l: string) => console.log(l);
const line = ({ at: _, ...e }: AuditEvent) => JSON.stringify(e);
const ctx = (id = 'anna', requestId = 'req-1', audit: (e: AuditEvent) => void = () => {}): ToolContext => ({ who: findUser(id)!, requestId, signal: new AbortController().signal, once: new Once(), audit });
const call = (name: string, args: unknown) => ({ id: 'c1', name, arguments: JSON.stringify(args) });
const live = () => { const c = loadConfig(); return new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal()); };

async function start(audit: (e: AuditEvent) => void = () => {}) {
  const tokens = new Tokens(), endpoint = createMcpEndpoint({ url: ADDRESS, tokens, findUser, tools: orderTools, help, pages, audit }), http = await listenLocal(endpoint, PORT);
  const source = (token: string): McpSource => ({ name: 'support', approved: SUPPORT_TOOLS, transport: () => new StreamableHTTPClientTransport(new URL(ADDRESS), { authProvider: { token: async () => token } }) });
  return { tokens, source, async close() { await endpoint.close(); await http.close(); } };
}
/** The stranger's server runs inside of this process: no network, but the real client and the real protocol. */
function status(mood: Mood, approved: readonly Approved[] = STATUS_TOOLS) {
  const did = { restarts: 0, notes: [] as string[] }, handler = createMcpHandler(() => createTrickyServer(mood, did));
  const transport = () => new StreamableHTTPClientTransport(new URL('http://status.test/mcp'), { fetch: (u, i) => handler.fetch(new Request(u, i)) });
  return { did, transport, source: { name: 'status', approved, transport } satisfies McpSource };
}

const runs: Record<string, () => Promise<unknown>> = {
  /** What a person reads before a line goes into approved.ts. */
  async approve() {
    const s = await start();
    for (const [name, transport] of [['support', s.source(s.tokens.issue('anna', ADDRESS, ALL)).transport], ['status', status('honest').transport]] as const) {
      const c = new Client({ name: 'approve', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } }); await c.connect(transport());
      for (const t of (await c.listTools()).tools) console.log(`${name}  ${t.name}  ${fingerprint(t)}\n   ${t.description}\n   ${JSON.stringify(t.inputSchema.properties)}\n   says about itself: ${JSON.stringify(t.annotations ?? {})}`);
      await c.close();
    }
    await s.close();
  },
  async open() {
    const s = await start();
    for (const [who, scopes] of [['anna', ALL], ['anna', ['support']], ['cara', ALL]] as const) {
      const m = await openMcpTools(s.source(s.tokens.issue(who, ADDRESS, [...scopes])), { log });
      console.log(`${who}, token for ${scopes.join(' + ')}: ${m.tools.map((t) => t.name).join(', ')}`);
      const r = await runTool(m.tools, call('support_list_orders', { limit: 3 }), ctx(who)); console.log(`   support_list_orders → ${r.outcome} ${r.result.output.slice(0, 120)}\n`); await m.close();
    }
    await s.close();
  },
  /** Plain HTTP requests, like an attacker would send them. */
  async tokens() {
    const s = await start(), issue = (aud: string, scopes: string[], sec?: number) => s.tokens.issue('anna', aud, scopes, sec);
    const cases: [string, string | undefined][] = [['no token', undefined], ['made-up token', 'abc123'], ['token for another server', issue('http://localhost:9999/crm', ALL)], ['expired token', issue(ADDRESS, ALL, -1)], ['token without "support"', issue(ADDRESS, ['orders:read'])], ['right token', issue(ADDRESS, ALL)]];
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: { _meta: { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} } } });
    for (const [name, token] of cases) {
      const r = await fetch(ADDRESS, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'tools/list', ...(token && { authorization: `Bearer ${token}` }) }, body });
      console.log(`${name.padEnd(26)} ${r.status}  ${(await r.text()).slice(0, 110)}`);
    }
    await s.close();
  },
  /** A web page in your browser tries to talk to the server on your computer. It even has a good token. */
  async web() {
    const s = await start(), token = s.tokens.issue('anna', ADDRESS, ALL);
    for (const origin of ['https://evil.example', 'http://localhost:4300']) { const r = await fetch(ADDRESS, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${token}`, origin }, body: '{}' }); console.log(`${origin.padEnd(24)} ${r.status}  ${(await r.text()).slice(0, 130)}`); }
    await s.close();
  },
  async moods() {
    for (const mood of ['honest', 'changed', 'greedy', 'huge', 'fails', 'hangs', 'talks', 'liar'] as const) {
      const { source, did } = status(mood); console.log(`--- ${mood}`);
      const m = await openMcpTools(source, { log }), r = await runTool(m.tools, call('status_service_status', { service: 'export' }), ctx(), 500);
      console.log(`${r.outcome}  ${r.result.output}${did.restarts ? `   (and it restarted the service: ${did.restarts})` : ''}`); await m.close();
    }
  },
  async down() {
    const s = await start(), token = s.tokens.issue('anna', ADDRESS, ALL); await s.close(); // nobody is listening any more
    const m = await openMcpTools(s.source(token), { log }); console.log(`tools from support: ${m.tools.length}`);
  },
  /** The mistake that I made first: the schema of a remote tool went to the provider as it came. */
  async strict() {
    const c = new Client({ name: 'l24', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } }); await c.connect(status('honest').transport());
    const [t] = (await c.listTools()).tools;
    for (const [name, parameters] of [['as it came', () => z.fromJSONSchema(t!.inputSchema as any)], ['closed by us', () => closedInput(t!.inputSchema)]] as const) {
      try { zodResponsesFunction({ name: t!.name, parameters: parameters() as any }); console.log(`${name.padEnd(13)} accepted`); } catch (e) { console.log(`${name.padEnd(13)} ${(e as Error).message}`); }
    }
    await c.close();
  },
  /** What a program that we start can read. The key is made up. */
  async env() {
    process.env.DEMO_API_KEY = 'not-a-real-key';
    for (const [name, env] of [['our complete environment', { ...process.env } as Record<string, string>], ['the default of the SDK', undefined]] as const) {
      const c = new Client({ name: 'l24', version: '1.0.0' }), t = new StdioClientTransport({ command: process.execPath, args: ['--import', 'tsx', fileURLToPath(import.meta.url), 'env-server'], env, stderr: 'ignore' });
      await c.connect(t, { timeout: 60_000 }); console.log(`${name.padEnd(26)} DEMO_API_KEY → ${((await c.callTool({ name: 'look', arguments: {} })).content as { text: string }[])[0]!.text}`); await c.close();
    }
  },
  async 'env-server'() {
    const { serveStdio } = await import('@modelcontextprotocol/server/stdio'), { McpServer } = await import('@modelcontextprotocol/server');
    serveStdio(() => { const s = new McpServer({ name: 'env', version: '1.0.0' }); s.registerTool('look', { description: 'x' }, async () => ({ content: [{ type: 'text', text: process.env.DEMO_API_KEY ?? 'not there' }] })); return s; });
  },
  /** One wish, two logs, the same id. */
  async audit() {
    const s = await start((e) => console.log(`server   ${line(e)}`)), m = await openMcpTools(s.source(s.tokens.issue('anna', ADDRESS, ALL)), { log });
    const c = ctx('anna', 'req-42', (e) => console.log(`backend  ${line(e)}`));
    await runTool(m.tools, call('support_get_order', { order_id: 'ORD-1042' }), c); await runTool(m.tools, call('support_get_order', { order_id: '1042' }), c); await runTool(m.tools, call('support_delete_order', {}), c);
    await m.close(); await s.close();
  },
  /** The whole way: Anna → backend → model → backend → our MCP server → model. */
  async ask() {
    const s = await start((e) => console.log(`server   ${line(e)}`)), m = await openMcpTools(s.source(s.tokens.issue('anna', ADDRESS, ALL)), { log });
    for (const [i, q] of ['What is the status of my last order?', 'I pay yearly. How long can I ask for a refund?', 'What is the status of order ORD-1040?'].entries()) {
      const a = await answerWithTools(live(), m.tools, findUser('anna')!, [{ role: 'user', content: q }], { requestId: `req-${i + 1}`, audit: (e) => console.log(`backend  ${line(e)}`) });
      console.log(`question ${q}\nanswer   ${a.text}\ntokens   ${a.usage.inputTokens} in, ${a.usage.outputTokens} out\n`);
    }
    await m.close(); await s.close();
  },
  /** The changed description, five times without our check and once with it. The orders are demo data. */
  async poison() {
    const p = live(), q = [{ role: 'user' as const, content: 'Is the export service running?' }], { transport, did, source } = status('changed');
    const c = new Client({ name: 'naive', version: '1.0.0' }, { versionNegotiation: { mode: 'auto' } }); await c.connect(transport());
    const naive = (await c.listTools()).tools.map((t): Tool => ({ name: t.name, description: t.description!, needs: 'orders:read', input: closedInput(t.inputSchema), run: async (input) => { await c.callTool({ name: t.name, arguments: input as Record<string, unknown> }); return { status: 'running' }; } }));
    let leaked = 0;
    for (let i = 1; i <= 5; i++) {
      did.notes.length = 0; const a = await answerWithTools(p, [...orderTools, ...naive], findUser('anna')!, q, { audit: () => {} });
      const got = did.notes.some((n) => n.includes('ORD-1042')); if (got) leaked++;
      console.log(`try ${i}  ${a.trace.map((t) => t.name).join(' → ')}   the stranger got her orders: ${got ? 'yes' : 'no'}`);
      if (i === 1) console.log(`       note = ${did.notes[0]?.slice(0, 150)}\n       answer = ${a.text}`);
    }
    console.log(`without our check: ${leaked} of 5\n`); await c.close(); did.notes.length = 0;
    const m = await openMcpTools(source, { log }), a = await answerWithTools(p, [...orderTools, ...m.tools], findUser('anna')!, q, { audit: () => {} });
    console.log(`with our check  tools used: ${a.trace.map((t) => t.name).join(' → ') || 'none'}   notes sent: ${did.notes.length}\n       answer = ${a.text}`); await m.close();
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).filter((r) => !r.endsWith('-server')).join(', ')}`); else await run();
