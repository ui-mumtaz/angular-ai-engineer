/** Lesson 15 runs. First: docker compose up -d --wait (in lab/). Usage: npm run l15 -- <load | recall | change>  (real OpenAI embeddings)   |   <migrate | table | gone | plan | speed>  (no key). */
import { readFile } from 'node:fs/promises';
import { loadConfig } from '../src/config.js';
import { connect, migrate } from '../src/db/db.js';
import { PUBLIC } from '../src/rag/access.js';
import { toChunks } from '../src/rag/chunk.js';
import { OpenAiEmbedder } from '../src/rag/embed.js';
import { ingest, type Passage } from '../src/rag/ingest.js';
import { PgIndex } from '../src/rag/pg-index.js';
import { QUESTIONS } from './l13-questions.js';

const pool = connect(), index = () => new PgIndex(pool, new OpenAiEmbedder(loadConfig().OPENAI_API_KEY!.reveal()));
const table = async (sql: string, v: unknown[] = []) => (await pool.query(sql, v)).rows as Record<string, unknown>[];
async function documents() {
  const all = new Map<string, Passage[]>();
  for (const p of await ingest()) all.set(p.file, [...(all.get(p.file) ?? []), p]);
  const f = 'security-handbook.md'; all.set(f, toChunks(f, await readFile(new URL(`../../knowledge-long/${f}`, import.meta.url), 'utf8')));
  return all;
}
async function load(docs: Map<string, Passage[]>) {
  const i = index(); let changed = 0, tokens = 0;
  for (const [file, passages] of docs) { const r = await i.save(file, passages, PUBLIC); if (r.changed) changed++; tokens += r.tokens; }
  return `${docs.size} documents, ${changed} changed, ${tokens} tokens paid`;
}
const count = async () => (await table('select (select count(*) from documents)::int documents, (select count(*) from passages)::int passages'))[0]!;

const runs: Record<string, () => Promise<void>> = {
  async migrate() { console.log('new migrations:', (await migrate(pool)).join(', ') || 'none'); },
  async load() { console.log(await load(await documents())); console.log(await count()); },
  async table() { for (const r of await table('select id, model, vector_dims(embedding) numbers, left(body, 40) body from passages order by id limit 4')) console.log(`${String(r.id).padEnd(28)} ${r.model}  ${r.numbers} numbers  ${r.body}…`); console.log(await count()); },
  /** The 24 questions of lesson 13, now answered by the database. The handbook is in there too, so there are more passages than before. */
  async recall() {
    const i = index();
    for (const list of ['ours', 'theirs'] as const) {
      let first = 0, top3 = 0; const missed: string[] = [];
      for (const q of QUESTIONS) { const hits = await i.search(q[list], 3), at = hits.findIndex((h) => h.passage.id === q.id); if (at === 0) first++; if (at >= 0) top3++; else missed.push(`${q[list]}  → ${hits[0]?.passage.id}`); }
      console.log(`${list.padEnd(7)} first ${first}/12   first three ${top3}/12`); for (const m of missed) console.log(`    missed: ${m}`);
    }
  },
  async change() {
    const docs = await documents(), old = docs.get('refunds.md')!;
    console.log(`nothing changed   ${await load(docs)}`);
    docs.set('refunds.md', old.map((p) => ({ ...p, text: p.text.replace('30 days', '45 days') })));
    console.log(`one sentence      ${await load(docs)}`);
    console.log(`in the database   ${(await table("select body from passages where id = 'refunds.md#time-limit'"))[0]!.body}`);
    docs.set('refunds.md', old); console.log(`changed back      ${await load(docs)}`);
  },
  /** Deletes a document inside a transaction that we roll back, so your data stays. */
  async gone() {
    const c = await pool.connect();
    const n = async () => (await c.query("select count(*)::int n from passages where file = 'refunds.md'")).rows[0].n;
    try { await c.query('begin'); console.log(`passages of refunds.md       ${await n()}`); await c.query("delete from documents where file = 'refunds.md'"); console.log(`after deleting the document  ${await n()}`); await c.query('rollback'); console.log(`after rollback               ${await n()}`); } finally { c.release(); }
  },
  /** What PostgreSQL really does with our query. */
  async plan() {
    for (const r of await table("explain (costs off) select id from passages where model = 'text-embedding-3-small' order by embedding <=> (select embedding from passages limit 1) limit 3")) console.log(r['QUERY PLAN']);
  },
  /** 20,000 made-up vectors in a temporary table: 200 topics with 100 neighbors each, 256 numbers. It measures the database, not a real text collection. */
  async speed() {
    const c = await pool.connect();
    try {
      let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) - 0.5;
      const topics = Array.from({ length: 200 }, () => Array.from({ length: 256 }, rnd));
      await c.query('create temp table v (id int, e vector(256))');
      for (let from = 0; from < 20_000; from += 1000) {
        const ids = Array.from({ length: 1000 }, (_, k) => from + k);
        await c.query('insert into v select * from unnest($1::int[], $2::vector[])', [ids, ids.map((id) => `[${topics[id % 200]!.map((x) => (x + rnd() * 0.8).toFixed(4)).join(',')}]`)]);
      }
      await c.query('analyze v');
      const qs = (await c.query<{ e: string }>('select e::text e from v where id % 1000 = 7')).rows.map((r) => r.e);
      const measure = async () => {
        const ids: number[][] = [], ms: number[] = [];
        for (const q of [...qs, ...qs]) { const t = performance.now(); ids.push((await c.query<{ id: number }>('select id from v order by e <=> $1::vector limit 10', [q])).rows.map((r) => r.id)); ms.push(performance.now() - t); }
        return { ids: ids.slice(0, qs.length), ms: ms.sort((a, b) => a - b)[qs.length]! }; // each question twice, the median counts
      };
      const exact = await measure();
      console.log(`20,000 rows, no index          median ${exact.ms.toFixed(1)} ms   exact`);
      const t = performance.now(); await c.query('create index on v using hnsw (e vector_cosine_ops)'); console.log(`building the index             ${((performance.now() - t) / 1000).toFixed(1)} s`);
      for (const ef of [10, 40, 200]) {
        await c.query(`set hnsw.ef_search = ${ef}`); const r = await measure();
        const same = r.ids.reduce((n, list, k) => n + list.filter((id) => exact.ids[k]!.includes(id)).length, 0);
        console.log(`with index, ef_search ${String(ef).padEnd(3)}      median ${r.ms.toFixed(1)} ms   ${same} of ${qs.length * 10} true neighbors`);
      }
    } finally { c.release(true); }
  },
};
const run = runs[process.argv[2] ?? ''];
try { if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run(); } finally { await pool.end(); }
