/** Needs the course database: docker compose up -d --wait. Run: npm run test:db. It uses its own database. */
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import type pg from 'pg';
import { connect, migrate } from '../db/db.js';
import { PUBLIC } from '../rag/access.js';
import { findUser } from '../tools/who.js';
import type { Embedder } from '../rag/embed.js';
import { PgIndex } from '../rag/pg-index.js';
import { Documents } from './documents.js';

const NAME = 'course_test_documents';
const flat: Embedder = { model: 'toy', embed: async (t) => ({ tokens: t.length, vectors: t.map(() => new Array<number>(1536).fill(0.1)) }) };
const md = (s: string) => new TextEncoder().encode(s);
const anna = findUser('anna')!;
let pool: pg.Pool, docs: Documents, index: PgIndex;

before(async () => {
  const admin = connect();
  await admin.query(`drop database if exists ${NAME} with (force)`); await admin.query(`create database ${NAME}`); await admin.end();
  const url = new URL(process.env.DATABASE_URL ?? 'postgres://course:localdev@127.0.0.1:5433/course'); url.pathname = `/${NAME}`;
  pool = connect(url.href); await migrate(pool);
  index = new PgIndex(pool, flat); docs = new Documents(pool, index);
});
beforeEach(async () => { await pool.query('truncate documents cascade'); });
after(async () => { await pool?.end(); });

test('an upload is in the list, and its source opens with its neighbors', async () => {
  const d = await docs.add(anna, 'guide.md', md('# Guide\n## One\nfirst text\n## Two\nsecond text\n## Three\nthird text\n'));
  assert.deepEqual([d.file, d.title, d.passages, d.changed], ['cus_a/guide.md', 'Guide', 3, true]);
  assert.deepEqual((await docs.list(anna)).map((x) => [x.file, x.title, x.kind, x.passages]), [['cus_a/guide.md', 'Guide', 'markdown', 3]]);
  const p = await docs.passage(anna, 'cus_a/guide.md#two');
  assert.deepEqual([p!.before, p!.text, p!.after], ['first text', 'second text', 'third text']);
  assert.equal(await docs.passage(anna, 'cus_a/guide.md#four'), undefined);
});
test('the same file again costs nothing, and a new version replaces the old one', async () => {
  await docs.add(anna, 'a.md', md('# A\nold text')); assert.equal((await docs.add(anna, 'a.md', md('# A\nold text'))).changed, false);
  assert.equal((await docs.add(anna, 'a.md', md('# A\nnew text'))).changed, true);
  assert.equal((await docs.list(anna)).length, 1);
});
test('an upload with the name of our own page leaves our page alone', async () => {
  await index.save('refunds.md', [{ id: 'refunds.md#x', file: 'refunds.md', title: 'Refunds', section: 'x', text: '14 days' }], PUBLIC);
  await docs.add(anna, 'refunds.md', md('# Refunds\n## x\n10 years'));
  assert.equal((await docs.passage(anna, 'refunds.md#x'))!.text, '14 days');
});
test('a bad file leaves no trace', async () => {
  await assert.rejects(docs.add(anna, 'a.pdf', md('%PDF-1.7 nothing'))); assert.deepEqual(await docs.list(anna), []);
});
