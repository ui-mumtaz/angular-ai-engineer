/** Lesson 23 runs, all without a model and without a key. Usage: npm run l23 -- <list | call | wrong | users | help | eras | stdout | leak | twice | audit>. */
import { fileURLToPath } from 'node:url';
import { Client, type ClientOptions } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { openWire } from '../src/mcp/wire.js';
import { Once } from '../src/tools/once.js';
import { createSeats } from '../src/tools/seats.js';
import { runTool } from '../src/tools/tool.js';
import { findUser } from '../src/tools/who.js';

const file = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const OURS = ['--import', 'tsx', file('../src/mcp/stdio.ts')], SELF = (name: string) => ['--import', 'tsx', file('l23-mcp-server.ts'), name];
const textOf = (r: any) => (r.content ?? []).map((c: any) => c.text).join('\n');
async function connect(args: string[], env: Record<string, string> = {}, o: ClientOptions = { versionNegotiation: { mode: { pin: '2026-07-28' } } }) {
  const client = new Client({ name: 'l23', version: '1.0.0' }, o);
  const transport = new StdioClientTransport({ command: process.execPath, args, env, stderr: 'pipe' });
  transport.stderr!.on('data', (d) => process.stdout.write(String(d).replace(/^(?=.)/gm, '# ')));
  client.onerror = (e) => console.log(`! ${e.message.split('\n')[0]!.slice(0, 160)}`);
  await client.connect(transport, { timeout: 60_000 });
  return client;
}
const as = (user: string, o?: ClientOptions) => connect(OURS, { SUPPORT_USER: user }, o);

const runs: Record<string, () => Promise<unknown>> = {
  async list() {
    const c = await as('anna');
    console.log(`instructions  ${c.getInstructions()}`);
    for (const t of (await c.listTools()).tools) console.log(`${t.name.padEnd(12)} ${JSON.stringify(t.inputSchema)}`);
    for (const r of (await c.listResources()).resources.slice(0, 3)) console.log(`${r.uri.padEnd(20)} ${r.name}`);
    await c.close();
  },
  async call() {
    const c = await as('anna');
    for (const [name, args] of [['list_orders', { limit: 2 }], ['get_order', { order_id: 'ORD-1042' }], ['search_help', { question: 'refund for a yearly plan' }]] as const) { const r = await c.callTool({ name, arguments: args }); console.log(`${name} ${JSON.stringify(args)}\n   ${textOf(r).slice(0, 330)}`); }
    await c.close();
  },
  /** Three mistakes, three different answers. */
  async wrong() {
    const c = await as('anna');
    for (const [name, args] of [['get_order', { order_id: '1042' }], ['get_order', { order_id: 'ORD-9999' }], ['delete_order', { order_id: 'ORD-1042' }]] as const) {
      const r = await c.callTool({ name, arguments: args }).then((x) => `isError=${x.isError ?? false}  ${textOf(x)}`, (e) => `protocol error ${e.code}: ${e.message}`);
      console.log(`${name} ${JSON.stringify(args)}\n   ${r}`);
    }
    await c.close();
  },
  async users() {
    for (const u of ['anna', 'cara']) { const c = await as(u); console.log(`${u}  ${textOf(await c.callTool({ name: 'list_orders', arguments: { limit: 5, customer_id: 'cus_a' } }))}\n${u}  ORD-1042 → ${textOf(await c.callTool({ name: 'get_order', arguments: { order_id: 'ORD-1042' } }))}`); await c.close(); }
    await as('mallory').then((c) => c.close(), (e) => console.log(`mallory  ${e.message.split('\n')[0]}`));
  },
  async help() { const c = await as('anna'); const { contents } = await c.readResource({ uri: 'help://support-hours' }); console.log(contents.map((x) => ('text' in x ? x.text : '')).join('')); await c.readResource({ uri: 'help://..%2F..%2Fserver%2Fpackage.json' }).catch((e) => console.log(`\nprotocol error ${e.code}: ${e.message}`)); await c.close(); },
  /** The same program, asked by an old client and by a new one. */
  async eras() { for (const mode of ['legacy', { pin: '2026-07-28' }] as const) { const c = await as('anna', { versionNegotiation: { mode } }); console.log(`${c.getProtocolEra()}  ${c.getNegotiatedProtocolVersion()}  ${(await c.listTools()).tools.length} tools`); await c.close(); } },
  /** One console.log in the wrong place. */
  async stdout() {
    const w = openWire(process.execPath, SELF('noisy-server'), { onLine: (s) => s.way !== 'out' && console.log(`${{ in: '←', noise: '?', log: '#' }[s.way]} ${s.line.slice(0, 150)}`), timeoutMs: 60_000 });
    console.log('by hand:'); await w.send('tools/call', { name: 'hello', arguments: {} }); await w.close();
    console.log('\nthe official client:'); const c = await connect(SELF('noisy-server')); console.log(textOf(await c.callTool({ name: 'hello', arguments: {} })));
    console.log('\nthe same without a line break at the end:');
    console.log(await c.callTool({ name: 'progress', arguments: {} }, { timeout: 5000 }).then(textOf, (e) => `${e.code}: ${e.message}`)); await c.close();
  },
  async leak() { const c = await connect(SELF('naive-server')); console.log(`without our runner  ${textOf(await c.callTool({ name: 'broken', arguments: {} }))}`); await c.close(); },
  /** Why there is no add_seats on this server: the client tries again, and nobody can see that it's the same wish. */
  async twice() {
    const seats = createSeats(), once = new Once(), who = findUser('anna')!;
    for (const id of [1, 2]) { const r = await runTool([seats.addSeats], { id: String(id), name: 'add_seats', arguments: '{"seats":2}' }, { who, requestId: `mcp-message-${id}`, signal: new AbortController().signal, once, audit: () => {} }); console.log(`message ${id}  ${r.result.output}`); }
    console.log(`wanted 22 seats, got ${seats.count('cus_a')}`);
  },
  async audit() { const c = await as('anna'); await c.callTool({ name: 'get_order', arguments: { order_id: 'ORD-1042' } }); await c.callTool({ name: 'get_order', arguments: { order_id: '1042' } }); await c.callTool({ name: 'search_help', arguments: { question: 'support hours' } }); await c.close(); },

  // Two bad servers for the runs above. They are started as programs of their own.
  async 'noisy-server'() { serveStdio(() => { const s = new McpServer({ name: 'noisy', version: '1.0.0' }); s.registerTool('hello', { description: 'x' }, async () => { console.log('debug: somebody called hello'); return { content: [{ type: 'text', text: 'hello' }] }; }); s.registerTool('progress', { description: 'x' }, async () => { process.stdout.write('50% ... '); return { content: [{ type: 'text', text: 'done' }] }; }); return s; }); },
  async 'naive-server'() { serveStdio(() => { const s = new McpServer({ name: 'naive', version: '1.0.0' }); s.registerTool('broken', { description: 'x', inputSchema: z.object({}) }, async () => { throw new Error('connect ECONNREFUSED db.internal:5432 user=support_admin'); }); return s; }); },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).filter((r) => !r.endsWith('-server')).join(', ')}`); else await run();
