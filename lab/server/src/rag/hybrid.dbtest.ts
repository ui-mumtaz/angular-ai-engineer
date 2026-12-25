/** Needs the course database: docker compose up -d --wait. Run: npm run test:db. It uses its own database. */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type pg from 'pg';
import { connect, migrate } from '../db/db.js';
import { findUser } from '../tools/who.js';
import { PUBLIC } from './access.js';
import type { Embedder } from './embed.js';
import { HybridIndex } from './hybrid.js';
import { PgIndex } from './pg-index.js';

const NAME = 'course_test_hybrid';
/** Knows one topic: money. For everything else, every passage is equally far away. */
const toy: Embedder = { model: 'toy', embed: async (t) => ({ tokens: t.length, vectors: t.map((x) => { const v = new Array<number>(1536).fill(0.001); if (/refund|money/i.test(x)) v[0] = 1; else v[1] = 1; return v; }) }) };
const ben = findUser('ben')!;
let pool: pg.Pool;
const ids = (hits: { passage: { id: string } }[]) => hits.map((h) => h.passage.id);

before(async () => {
  const admin = connect();
  await admin.query(`drop database if exists ${NAME} with (force)`); await admin.query(`create database ${NAME}`); await admin.end();
  const url = new URL(process.env.DATABASE_URL ?? 'postgres://course:localdev@127.0.0.1:5433/course'); url.pathname = `/${NAME}`;
  pool = connect(url.href); await migrate(pool);
  const index = new PgIndex(pool, toy), P = (file: string, section: string, text: string, audience: string) => ({ id: `${file}#${section}`, file, title: file, section, text, meta: { audience } });
  await index.save('codes', [P('codes', 'E4016', 'The file has a wrong type.', 'customers'), P('codes', 'E4017', 'The import has more rows than your plan allows.', 'customers'), P('codes', 'E4018', 'A column has two kinds of values.', 'customers')], PUBLIC);
  await index.save('refunds', [P('refunds', 'limit', 'A refund is possible within 14 days.', 'customers')], PUBLIC);
  await index.save('internal', [P('internal', 'exception', 'A team lead can approve a late refund.', 'staff')], PUBLIC);
});
after(async () => { await pool?.end(); });

test('a code is found by its letters, small or big, and not its neighbor', async () => {
  const i = new HybridIndex(pool, toy);
  for (const q of ['E4017', 'what is e4017?']) assert.deepEqual(ids(await i.words(ben, q, 3)), ['codes#E4017']);
  assert.equal((await i.both(ben, 'E4017', 3))[0]!.passage.id, 'codes#E4017');
});
test('a whole sentence needs "one word is enough"', async () => {
  const i = new HybridIndex(pool, toy), q = 'I see a red box with E4017, what can I do now?';
  assert.deepEqual(await i.words(ben, q, 3, 'all'), []); assert.equal((await i.words(ben, q, 3))[0]!.passage.id, 'codes#E4017');
});
test('the filter works in both searches, before the limit', async () => {
  const i = new HybridIndex(pool, toy, { where: { audience: 'customers' } });
  assert.deepEqual(ids(await i.meaning(ben, 'refund', 1)), ['refunds#limit']); assert.deepEqual(ids(await i.words(ben, 'late refund', 1)), ['refunds#limit']);
  assert.deepEqual(ids(await new HybridIndex(pool, toy, { where: { audience: 'nobody' } }).both(ben, 'refund', 3)), []);
});
test('a question is never SQL and never an operator', async () => {
  const i = new HybridIndex(pool, toy);
  for (const q of ["'); drop table passages; --", '!!! & | ( <-> :*', "it's \\ 'E4017':A", '']) await i.words(ben, q, 3);
  assert.equal((await i.words(ben, 'E4017', 1)).length, 1);
});
test('when the embeddings or the reranker are down, there is still an answer, and a line in the log', async () => {
  const seen: string[] = [], down = { model: 'toy', embed: async () => { throw new Error('down'); } }, onProblem = (p: string) => seen.push(p);
  assert.deepEqual(ids(await new HybridIndex(pool, down, { onProblem }).search(ben, 'E4017', 3)), ['codes#E4017']);
  assert.equal((await new HybridIndex(pool, toy, { onProblem, reranker: { rerank: async () => { throw new Error('slow'); } } }).search(ben, 'E4017', 1))[0]!.passage.id, 'codes#E4017');
  assert.deepEqual(seen, ['meaning: down', 'rerank: slow']);
});
