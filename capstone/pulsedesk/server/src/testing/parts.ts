/** For tests and scripts: a model that follows a script, an embedder without a network, a fresh database, and a small browser. */
import type { AddressInfo } from 'node:net';
import { createHash } from 'node:crypto';
import type pg from 'pg';
import { DEMO_USERS } from '../../db/seed/demo-accounts.js';
import type { ModelEvent, StructuredRequest, TextResult, ToolTurn, ToolTurnRequest } from '../ai/contract.js';
import type { FullProvider } from '../ai/desk-ai.js';
import { ProviderError } from '../ai/provider-error.js';
import { readStructured } from '../ai/structured.js';
import { seedDemo } from '../auth/seed.js';
import { connect, migrate } from '../db/db.js';
import { createDesk, type DeskOptions } from '../desk.js';
import { PUBLIC } from '../rag/access.js';
import type { Embedder } from '../rag/embed.js';
import { ingest } from '../rag/ingest.js';
import { PgIndex } from '../rag/pg-index.js';
import { Health } from '../telemetry/health.js';
import type { AuditEvent } from '../tools/audit.js';

export type Say = string | { name: string; args: object }[] | ProviderError | ((req: ToolTurnRequest) => Say | Promise<Say>);
/** `rounds` are the answers of the agent, one after another. `data` are the answers with a schema, by the name of the schema. */
export class ScriptedModel implements FullProvider {
  readonly asked: ToolTurnRequest[] = [];
  readonly structured: StructuredRequest<any>[] = [];
  readonly model = 'gpt-6-luna'; // a real name, so there is a price
  constructor(readonly name: 'openai' | 'claude' = 'openai', public rounds: Say[] = [], public data: Record<string, unknown> = {}) {}
  private meta() { return { provider: this.name, model: this.model, finish: 'complete' as const, usage: { inputTokens: 1_000, outputTokens: 100 }, providerRequestId: 'req_test' }; }
  async toolTurn(req: ToolTurnRequest): Promise<ToolTurn> {
    this.asked.push(req);
    let say = this.rounds.shift() ?? 'I have nothing more to say.';
    while (typeof say === 'function') say = await say(req);
    if (say instanceof ProviderError) throw say;
    const calls = typeof say === 'string' ? [] : say.map((c, i) => ({ id: `call_${this.asked.length}_${i}`, name: c.name, arguments: JSON.stringify(c.args) }));
    return { ...this.meta(), text: typeof say === 'string' ? say : '', calls, items: [{ by: this.name, calls }] };
  }
  async generateStructured(req: StructuredRequest<any>) {
    this.structured.push(req);
    const d = this.data[req.schemaName];
    if (d === undefined) throw new ProviderError('unavailable', this.name);
    return readStructured(req.schema, { ...this.meta(), text: JSON.stringify(typeof d === 'function' ? d(req) : d) }) as any;
  }
  async generateText(): Promise<TextResult> { return { ...this.meta(), text: 'text' }; }
  async *streamText(): AsyncIterable<ModelEvent> { yield { type: 'delta', text: 'text' }; yield { type: 'done', ...this.meta() }; }
}

/** Texts with the same words get similar vectors. Enough for a test, and nothing for a customer. */
export class WordEmbedder implements Embedder {
  readonly model = 'text-embedding-3-small';
  async embed(texts: string[]) {
    return { tokens: texts.length * 10, vectors: texts.map((t) => {
      const v = new Array<number>(1536).fill(0.0001);
      for (const w of t.toLowerCase().match(/[a-z]{3,}/g) ?? []) { const at = createHash('md5').update(w).digest().readUInt16LE(0) % 1536; v[at]! += 1; }
      return v;
    }) };
  }
}

const SERVER = process.env.TEST_DATABASE_URL ?? 'postgres://pulsedesk:localdev@127.0.0.1:5434/pulsedesk';
/** Always a new database with a name for tests, and never the one with your data. */
export async function freshDatabase(name: string, pages: Embedder | false = new WordEmbedder()): Promise<{ pool: pg.Pool; drop: () => Promise<void> }> {
  if (!/^test_[a-z0-9_]+$/.test(name)) throw new Error('The name of a test database starts with test_');
  const admin = async (sql: string[]) => { const p = connect(SERVER); try { for (const s of sql) await p.query(s); } finally { await p.end(); } };
  await admin([`drop database if exists ${name} with (force)`, `create database ${name}`]);
  const url = new URL(SERVER); url.pathname = `/${name}`;
  const pool = connect(url.href); pool.on('error', () => {});
  await migrate(pool); await seedDemo(pool);
  if (pages) { const index = new PgIndex(pool, pages); for (const [file, p] of Map.groupBy(await ingest(), (x) => x.file)) await index.save(file, p, PUBLIC); }
  return { pool, drop: async () => { await pool.end(); await admin([`drop database if exists ${name} with (force)`]); } };
}

/** The real application on a free port, with the parts of the test. */
export async function startDesk(pool: pg.Pool, models: readonly FullProvider[], o: Partial<DeskOptions> = {}) {
  const events: AuditEvent[] = [];
  const desk = await createDesk({ pool, models, embedder: new WordEmbedder(), publicUrl: 'http://localhost:3200', dailyUsd: () => 1, health: new Health(), audit: (e) => events.push(e), ...o });
  const server = desk.app.listen(0); await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${(server.address() as AddressInfo).port}`;
  return { ...desk, base, events, browser: () => new Browser(base), as: (id: string) => new Browser(base).as(id), /** The power goes off: nobody waits for anything. */ kill: () => { server.closeAllConnections(); server.close(); }, stop: async () => { await desk.idle(); server.closeAllConnections(); await new Promise<void>((r) => server.close(() => r())); await desk.close(); } };
}

/** It keeps the cookie, and it says that the request comes from our own page. */
export class Browser {
  cookie = '';
  constructor(private readonly base: string, readonly headers: Record<string, string> = { 'sec-fetch-site': 'same-origin' }) {}
  async send(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const raw = body instanceof Uint8Array;
    const res = await fetch(this.base + path, { method, headers: { ...this.headers, ...(this.cookie && { cookie: this.cookie }), ...(body !== undefined && { 'content-type': raw ? 'application/octet-stream' : 'application/json' }), ...headers }, body: body === undefined ? undefined : raw ? body as Uint8Array<ArrayBuffer> : JSON.stringify(body) });
    const set = res.headers.get('set-cookie'); if (set) this.cookie = set.split(';')[0]!;
    const text = await res.text(); let json: any; try { json = JSON.parse(text); } catch { json = text; }
    return { status: res.status, body: json, headers: res.headers };
  }
  async as(id: string) { const u = DEMO_USERS.find((x) => x.id === id)!; const r = await this.send('POST', '/api/sign-in', { email: u.email, password: u.password }); if (r.status !== 200) throw new Error(`sign-in ${id}: ${r.status}`); return this; }
  /** Starts a conversation if there is none, asks, and reads the stream to its end. */
  async ask(question: string, o: { conversation?: string; requestId?: string } = {}) {
    const id = o.conversation ?? (await this.send('POST', '/api/conversations', { title: question })).body.id as string, requestId = o.requestId ?? crypto.randomUUID();
    const r = await this.send('POST', `/api/conversations/${id}/questions`, { question, requestId });
    const events = typeof r.body === 'string' ? r.body.split('\n\n').flatMap((f) => { const d = f.split('\n').find((l) => l.startsWith('data: ')); return d ? [JSON.parse(d.slice(6))] : []; }) : [];
    return { id, requestId, status: r.status, body: r.body, steps: events.filter((e) => e.type === 'step').map((e) => e.label as string), message: events.find((e) => e.type === 'answer')?.message, error: events.find((e) => e.type === 'error') };
  }
}
