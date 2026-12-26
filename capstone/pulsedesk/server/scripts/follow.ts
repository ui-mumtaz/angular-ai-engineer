/** One question on its way through the whole application, with the real model. Then the same data for a program, over MCP. Usage: npm run follow   (less than a tenth of a cent) */
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { modelsFrom, type FullProvider } from '../src/ai/desk-ai.js';
import { loadConfig } from '../src/config.js';
import { OpenAiEmbedder } from '../src/rag/embed.js';
import { freshDatabase, startDesk } from '../src/testing/parts.js';

const c = loadConfig(), embedder = new OpenAiEmbedder(c.OPENAI_API_KEY!.reveal()), { pool, drop } = await freshDatabase('test_follow', embedder), log = console.log; console.log = () => {};
let t0 = 0; const at = () => `${((performance.now() - t0) / 1000).toFixed(2)} s`.padStart(7);
/** Sits right in front of the real SDK, so it sees exactly what leaves our server. */
const spy = (m: FullProvider): FullProvider => new Proxy(m, { get(target, key) {
  if (key !== 'toolTurn') { const v = Reflect.get(target, key); return typeof v === 'function' ? v.bind(target) : v; }
  return async (req: Parameters<FullProvider['toolTurn']>[0], signal?: AbortSignal) => {
    log(`${at()}  → model   "${req.messages.at(-1)!.content}"   ${req.messages.length} message(s), ${req.steps.length} step(s), tools: ${req.tools.map((x) => x.name).join(', ')}`);
    const r = await target.toolTurn(req, signal);
    log(`${at()}  ← model   ${r.calls.length ? r.calls.map((x) => `${x.name}(${x.arguments})`).join(' + ') : `"${r.text}"`}`);
    return r;
  };
} });
const d = await startDesk(pool, modelsFrom(c).map(spy), { embedder, audit: (e) => log(`${at()}    tool    ${e.tool}: ${e.outcome}`) });
try {
  const anna = await d.as('anna');
  const ask = async (who: typeof anna, name: string, q: string, conversation?: string) => {
    log(`\n${name}: ${q}`); t0 = performance.now(); const a = await who.ask(q, { conversation });
    log(`${at()}  the page shows: ${a.steps.join(' → ')} → answer\n         pages: ${(a.message.detail.pages ?? []).map((p: any) => `${p.title}/${p.section}`).join(', ') || '-'}\n         status line: ${a.message.detail.status ?? '-'}`);
    return a;
  };
  const a = await ask(anna, 'anna', 'You charged my card 4111 1111 1111 1111 for ORD-1042. How long can I get a refund?');
  await ask(anna, 'anna', 'Then please ask for the refund. We bought it twice.', a.id);
  await ask(await d.as('ben'), 'ben', 'Please ask for a refund of ORD-1042.');
  const saved = (await pool.query("select text from messages where role = 'user' order by id limit 1")).rows[0].text;
  log(`\nin our database: "${saved}"`);
  await d.idle();
  log('\nthe bill'); for (const r of (await pool.query('select customer_id, feature, provider, input_tokens, output_tokens, cost_usd::float usd, ms from usage_events order by id')).rows) log(`   ${r.customer_id}  ${r.feature.padEnd(9)} ${r.provider}  ${String(r.input_tokens).padStart(5)} in ${String(r.output_tokens ?? 0).padStart(4)} out  ${r.usd.toFixed(6)} USD  ${String(r.ms).padStart(5)} ms`);
  log('\nthe same rooms for a program (MCP)'); t0 = performance.now();
  const { body } = await anna.send('POST', '/api/mcp-tokens', {}), client = new Client({ name: 'follow', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', d.base), { requestInit: { headers: { authorization: `Bearer ${body.token}` } } }));
  log(`${at()}  tools: ${(await client.listTools()).tools.map((x) => x.name).join(', ')}`);
  const show = async (id: string) => log(`${at()}  get_order ${id}: ${JSON.stringify(((await client.callTool({ name: 'get_order', arguments: { order_id: id } })) as any).content[0].text).slice(0, 170)}`);
  await show('ORD-1042'); await show('ORD-1041');
  await client.close();
} finally { await d.stop(); await drop(); }
