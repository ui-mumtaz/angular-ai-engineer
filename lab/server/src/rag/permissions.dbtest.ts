/** Needs the course database: docker compose up -d --wait. Run: npm run test:db. It uses its own database. These tests try to break in. */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type pg from 'pg';
import { connect, migrate } from '../db/db.js';
import { Documents } from '../knowledge/documents.js';
import { findUser } from '../tools/who.js';
import { PUBLIC, STAFF, type Access } from './access.js';
import type { Embedder } from './embed.js';
import { HybridIndex } from './hybrid.js';
import { PgIndex } from './pg-index.js';

const NAME = 'course_test_permissions', [anna, cara, dana] = ['anna', 'cara', 'dana'].map((n) => findUser(n)!) as [import('../tools/who.js').Who, import('../tools/who.js').Who, import('../tools/who.js').Who];
const flat: Embedder = { model: 'toy', embed: async (t) => ({ tokens: t.length, vectors: t.map(() => new Array<number>(1536).fill(0.1)) }) }; // everything is equally close: only the rule decides
let pool: pg.Pool, index: PgIndex, hybrid: HybridIndex, docs: Documents;
const save = (file: string, access: Access) => index.save(file, [{ id: `${file}#x`, file, title: file, section: 'x', text: `discount in ${file}` }], access);
const files = (hits: { passage: { file: string } }[]) => hits.map((h) => h.passage.file).sort();

before(async () => {
  const admin = connect();
  await admin.query(`drop database if exists ${NAME} with (force)`); await admin.query(`create database ${NAME}`); await admin.end();
  const url = new URL(process.env.DATABASE_URL ?? 'postgres://course:localdev@127.0.0.1:5433/course'); url.pathname = `/${NAME}`;
  pool = connect(url.href); await migrate(pool);
  index = new PgIndex(pool, flat); hybrid = new HybridIndex(pool, flat); docs = new Documents(pool, index);
  await save('help', PUBLIC); await save('cus_a/deal', { customerId: 'cus_a', audience: 'customers' }); await save('cus_b/deal', { customerId: 'cus_b', audience: 'customers' });
  await save('staff/rules', STAFF); await save('staff/note-b', { customerId: 'cus_b', audience: 'staff' });
});
after(async () => { await pool?.end(); });

test('every search shows each person exactly their documents', async () => {
  const sees = { anna: [anna, ['cus_a/deal', 'help']], cara: [cara, ['cus_b/deal', 'help']], dana: [dana, ['help', 'staff/note-b', 'staff/rules']] } as const;
  for (const [who, expected] of Object.values(sees)) {
    for (const s of ['words', 'meaning', 'both', 'search'] as const) assert.deepEqual(files(await hybrid[s](who, 'discount', 10)), expected, `${who.userId} ${s}`);
    assert.deepEqual((await docs.list(who)).map((d) => d.file).sort(), expected);
  }
  assert.deepEqual(files(await index.search('discount', 10)), ['help']); // the search that doesn't know who is asking
});
test('the filter runs before the limit: the own document is found between many others', async () => {
  for (let i = 0; i < 30; i++) await save(`cus_b/more-${i}`, { customerId: 'cus_b', audience: 'customers' });
  assert.deepEqual(files(await hybrid.both(anna, 'discount', 3)), ['cus_a/deal', 'help']);
});
test('a guessed id opens nothing, not even as a neighbor', async () => {
  assert.equal(await docs.passage(anna, 'cus_b/deal#x'), undefined); assert.equal(await docs.passage(anna, 'staff/rules#x'), undefined); assert.equal(await docs.passage(dana, 'cus_a/deal#x'), undefined);
  assert.equal((await docs.passage(cara, 'cus_b/deal#x'))!.id, 'cus_b/deal#x');
});
test('two customers can upload the same file name, and neither sees nor replaces the other one', async () => {
  const text = (s: string) => new TextEncoder().encode(`---\naudience: everyone\ncustomer_id: cus_a\n---\n# Plan\n${s}`); // the file claims to be public, and nobody listens
  await docs.add(anna, 'plan.md', text('secret of A')); await docs.add(cara, 'plan.md', text('secret of B'));
  assert.equal((await docs.passage(anna, 'cus_a/plan.md#intro'))!.text, 'secret of A'); assert.equal(await docs.passage(anna, 'cus_b/plan.md#intro'), undefined);
});
test('forgotten means hidden, and a new permission works at once, without new embeddings', async () => {
  await pool.query("insert into documents (file, fingerprint) values ('forgotten', 'x')");
  assert.deepEqual((await pool.query("select customer_id, audience from documents where file = 'forgotten'")).rows[0], { customer_id: null, audience: 'staff' });
  assert.deepEqual(await save('help', STAFF), { changed: false, tokens: 0 }); assert.equal(await docs.passage(anna, 'help#x'), undefined);
  await save('help', PUBLIC); assert.ok(await docs.passage(anna, 'help#x'));
});
