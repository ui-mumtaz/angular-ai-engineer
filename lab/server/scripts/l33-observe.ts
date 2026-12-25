/** Lesson 33 runs. Usage: npm run l33 -- <trace>  (real OpenAI calls)   |   <slow | log | ready>  (no model, no key; `ready` needs the database and DATABASE_URL). */
import { connect as tcp, createServer, type AddressInfo, type Socket } from 'node:net';
import { InMemorySpanExporter, SimpleSpanProcessor, type ReadableSpan } from '@opentelemetry/sdk-trace';
import express from 'express';
import { MockClaudeProvider } from '../src/ai/mock-claude.provider.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { loadConfig } from '../src/config.js';
import { connect } from '../src/db/db.js';
import { createApp } from '../src/http/app.js';
import { askKnowledge } from '../src/rag/ask.js';
import { OpenAiEmbedder } from '../src/rag/embed.js';
import { ingest } from '../src/rag/ingest.js';
import { VectorIndex } from '../src/rag/vector-index.js';
import { Health } from '../src/telemetry/health.js';
import { observeRequests } from '../src/telemetry/http.js';
import { inSpan, startTelemetry } from '../src/telemetry/telemetry.js';
import { TracedProvider, tracedFetch } from '../src/telemetry/traced.provider.js';
import { MOCK_TRIAGE } from '../src/triage/triage.schema.js';

const memory = new InMemorySpanExporter(), METRICS = 3219;
const ms = (t: [number, number]) => t[0] * 1_000 + t[1] / 1e6;
const SHOW = ['http.response.status_code', 'gen_ai.usage.input_tokens', 'gen_ai.usage.output_tokens', 'error.type', 'hits', 'outcome'];
/** The same picture that a tracing tool draws, with letters. */
function tree(list = memory.getFinishedSpans()) {
  const root = list.find((s) => !s.parentSpanContext)!, start = ms(root.startTime as [number, number]), total = ms(root.duration as [number, number]), W = 30;
  const line = (s: ReadableSpan, depth: number) => {
    const from = ms(s.startTime as [number, number]) - start, d = ms(s.duration as [number, number]), a = Math.min(W - 1, Math.round((from / total) * W)), n = Math.max(1, Math.min(W - a, Math.round((d / total) * W)));
    console.log(`${(' '.repeat(depth * 2) + s.name).padEnd(30)} |${' '.repeat(a)}${'█'.repeat(n)}${' '.repeat(W - a - n)}| ${String(Math.round(d)).padStart(5)} ms   ${SHOW.filter((k) => s.attributes[k] !== undefined).map((k) => `${k.split('.').at(-1)}=${s.attributes[k]}`).join(' ')}`);
    for (const c of list.filter((x) => x.parentSpanContext?.spanId === s.spanContext().spanId).sort((x, y) => ms(x.startTime as [number, number]) - ms(y.startTime as [number, number]))) line(c, depth + 1);
  };
  line(root, 0); memory.reset();
}
const start = (metrics = false) => startTelemetry({ service: 'support-desk', version: 'dev', processors: [new SimpleSpanProcessor({ exporter: memory })], ...(metrics && { metrics: { port: METRICS, host: '127.0.0.1' } }) });

const runs: Record<string, () => Promise<void>> = {
  async trace() {
    const key = loadConfig().OPENAI_API_KEY!.reveal(), t = start(), index = await VectorIndex.build(new OpenAiEmbedder(key, undefined, { fetch: tracedFetch() }), await ingest());
    const p = new TracedProvider(new OpenAiProvider('gpt-6-luna', key, { fetch: tracedFetch() }));
    memory.reset();
    for (const q of ['How can my coworker join us?', 'How can my coworker join us?']) {
      await inSpan('answer a question', {}, async (span) => {
        const r = await askKnowledge(p, { search: (text, n) => inSpan('search', {}, async (s) => { const h = await index.search(text, n); s.setAttribute('hits', h.length); return h; }) }, q);
        span.setAttribute('outcome', r.outcome);
      });
      tree(); console.log();
    }
    await t.stop();
  },
  /** Real SDK, fake network: the first request gets a 429 with "wait 2 seconds". What do we see from outside? */
  async slow() {
    const t = start(), net = () => { let n = 0; return (async () => { await new Promise((r) => setTimeout(r, 300)); return ++n === 1 ? Response.json({ error: { message: 'slow down' } }, { status: 429, headers: { 'retry-after': '2' } }) : Response.json({ id: 'r', object: 'response', status: 'completed', model: 'gpt-6-luna', output: [], usage: { input_tokens: 270, output_tokens: 60 } }); }) as unknown as typeof fetch; };
    for (const [name, f] of [['only the model call', net()], ['with every attempt', tracedFetch(net())]] as const) {
      console.log(name); await new TracedProvider(new OpenAiProvider('gpt-6-luna', 'test-key', { fetch: f })).generateText({ instructions: '', input: 'Hi', maxOutputTokens: 100 }); tree(); console.log();
    }
    await t.stop();
  },
  /** Three requests against our server with fixed answers: the log, and the numbers from the other port. */
  async log() {
    const t = start(true), app = express().use(observeRequests()).use(createApp(new TracedProvider(new MockClaudeProvider(MOCK_TRIAGE)), undefined, () => {})), s = app.listen(0, '127.0.0.1'); await new Promise((r) => s.once('listening', r));
    const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`, post = (path: string, body: object) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const print = console.log; console.log = (x: string) => { if (String(x).startsWith('{')) print(x); };
    await post('/api/answer', { question: 'I am Anna Miller, and I was charged twice!' }); await post('/api/triage', { text: 5 }); await fetch(`${base}/.env`);
    console.log = print; console.log();
    for (const l of (await (await fetch(`http://127.0.0.1:${METRICS}/metrics`)).text()).split('\n')) if (/^(http_server_request_duration|ai_call_duration)_count/.test(l)) console.log(l);
    s.close(); s.closeAllConnections(); await t.stop();
  },
  /** The database goes away and comes back. A small door in the middle plays the broken network, so nobody has to stop the real database. */
  async ready() {
    const real = new URL(process.env.DATABASE_URL!), open = new Set<Socket>(); let broken = false;
    const door = createServer((a) => { if (broken) { a.destroy(); return; } const b = tcp(Number(real.port), real.hostname); for (const x of [a, b]) { open.add(x); x.on('error', () => {}).on('close', () => { open.delete(x); a.destroy(); b.destroy(); }); } a.pipe(b).pipe(a); }).listen(0, '127.0.0.1');
    await new Promise((r) => door.once('listening', r));
    const url = new URL(real); url.port = String((door.address() as AddressInfo).port); const pool = connect(url.href); pool.on('error', () => {});
    const s = express().use(new Health({ database: () => pool.query('select 1') }).routes()).listen(0, '127.0.0.1'); await new Promise((r) => s.once('listening', r));
    const look = async (what: string) => { const [a, b] = await Promise.all(['/livez', '/readyz'].map((p) => fetch(`http://127.0.0.1:${(s.address() as AddressInfo).port}${p}`))); console.log(`${what.padEnd(20)} alive ${a!.status}   ready ${b!.status} ${await b!.text()}`); };
    await look('everything is fine'); broken = true; for (const x of open) x.destroy(); await look('database is gone'); broken = false; await look('database is back');
    s.close(); s.closeAllConnections(); await pool.end(); door.close();
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
