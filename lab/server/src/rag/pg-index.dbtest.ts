/** Needs the course database: docker compose up -d --wait. Run: npm run test:db. It uses its own database, never the one with your data. */
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import type pg from 'pg';
import { connect, inTransaction, migrate } from '../db/db.js';
import { PUBLIC } from './access.js';
import type { Embedder } from './embed.js';
import type { Passage } from './ingest.js';
import { PgIndex } from './pg-index.js';

const NAME = 'course_test';
let pool: pg.Pool;
/** Three topics in the first three of 1,536 numbers. */
class Toy implements Embedder {
  calls = 0; size = 1536;
  constructor(readonly model = 'toy') {}
  async embed(texts: string[]) { this.calls++; return { tokens: texts.length, vectors: texts.map((t) => { const v = new Array<number>(this.size).fill(0.001); [/refund/i, /colleague|coworker/i, /phone/i].forEach((r, i) => { if (r.test(t)) v[i] = 1; }); return v; }) }; }
}
const P = (file: string, section: string, text: string): Passage => ({ id: `${file}#${section}`, file, title: file, section, text });
const count = async (sql = 'select count(*)::int n from passages') => (await pool.query<{ n: number }>(sql)).rows[0]!.n;

before(async () => {
  const admin = connect();
  await admin.query(`drop database if exists ${NAME} with (force)`); await admin.query(`create database ${NAME}`); await admin.end();
  const url = new URL(process.env.DATABASE_URL ?? 'postgres://course:localdev@127.0.0.1:5433/course'); url.pathname = `/${NAME}`;
  pool = connect(url.href);
  assert.deepEqual((await migrate(pool)).slice(0, 2), ['001_passages.sql', '002_passages_hnsw.sql']); // later lessons add more
});
beforeEach(async () => { await pool.query('truncate documents cascade'); });
after(async () => { await pool?.end(); });

test('a migration runs once', async () => { assert.deepEqual((await migrate(pool)).slice(0, 2), []); });

test('save and search: the closest passage comes first, with its score', async () => {
  const index = new PgIndex(pool, new Toy());
  await index.save('a.md', [P('a.md', 'x', 'Refund rules'), P('a.md', 'y', 'Invite a colleague')], PUBLIC);
  const [h] = await index.search('How can my coworker join us?', 1);
  assert.equal(h!.passage.id, 'a.md#y'); assert.equal(h!.passage.text, 'Invite a colleague'); assert.ok(h!.score > 0.99);
});
test('an unchanged document is not embedded again', async () => {
  const e = new Toy(), index = new PgIndex(pool, e), doc = [P('a.md', 'x', 'Refund rules')];
  await index.save('a.md', doc, PUBLIC);
  assert.deepEqual(await index.save('a.md', doc, PUBLIC), { changed: false, tokens: 0 });
  assert.equal(e.calls, 1);
});
test('a new version replaces the old one: no passage of the old version is left', async () => {
  const index = new PgIndex(pool, new Toy());
  await index.save('a.md', [P('a.md', 'x', 'Refund: 30 days'), P('a.md', 'old', 'Refund by phone')], PUBLIC);
  await index.save('a.md', [P('a.md', 'x', 'Refund: 45 days')], PUBLIC);
  assert.deepEqual((await pool.query('select body from passages')).rows, [{ body: 'Refund: 45 days' }]);
});
test('an error in the middle changes nothing', async () => {
  const index = new PgIndex(pool, new Toy());
  await index.save('a.md', [P('a.md', 'x', 'Refund: 30 days')], PUBLIC);
  await assert.rejects(index.save('a.md', [P('a.md', 'x', 'Refund: 45 days'), P('a.md', 'x', 'the same id again')], PUBLIC), /duplicate key/);
  assert.deepEqual((await pool.query('select body from passages')).rows, [{ body: 'Refund: 30 days' }]);
  assert.equal((await index.save('a.md', [P('a.md', 'x', 'Refund: 30 days')], PUBLIC)).changed, false); // the fingerprint went back, too
});
test('deleting a document deletes its passages, and files that are gone are found', async () => {
  const index = new PgIndex(pool, new Toy());
  for (const f of ['a.md', 'b.md', 'c.md']) await index.save(f, [P(f, 'x', 'Refund')], PUBLIC);
  assert.equal(await index.remove('a.md'), true); assert.equal(await index.remove('a.md'), false);
  assert.deepEqual(await index.removeOthers(['b.md']), ['c.md']);
  assert.equal(await count(), 1);
});
test('passages of another model are never compared', async () => {
  await new PgIndex(pool, new Toy('old')).save('a.md', [P('a.md', 'x', 'Refund')], PUBLIC);
  assert.deepEqual(await new PgIndex(pool, new Toy('new')).search('Refund', 3), []);
});
test('a vector with the wrong length is refused by the database', async () => {
  const e = new Toy(); e.size = 3;
  await assert.rejects(new PgIndex(pool, e).save('a.md', [P('a.md', 'x', 'Refund')], PUBLIC), /expected 1536 dimensions, not 3/);
  assert.equal(await count('select count(*)::int n from documents'), 0);
});
test('text from a user is a value, never SQL', async () => {
  const index = new PgIndex(pool, new Toy()), evil = "'); drop table passages; --";
  await index.save(evil, [P(evil, 'x', evil)], PUBLIC);
  assert.equal((await index.search(evil, 1))[0]!.passage.text, evil);
});
test('a failed transaction gives its connection back', async () => {
  for (let i = 0; i < 12; i++) await assert.rejects(inTransaction(pool, async (c) => { await c.query('select 1/0'); }), /division by zero/); // the pool has 5
  assert.equal(await count(), 0);
});
