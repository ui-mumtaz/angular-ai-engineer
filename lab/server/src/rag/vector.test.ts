import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pack, toChunks } from './chunk.js';
import { CachedEmbedder, OpenAiEmbedder, type Embedder } from './embed.js';
import { ingest } from './ingest.js';
import { similarity, VectorIndex } from './vector-index.js';

const LONG = await readFile(new URL('../../../knowledge-long/security-handbook.md', import.meta.url), 'utf8');
/** Counts three topics. Enough to test our code; it says nothing about a real embedding model. */
class ToyEmbedder implements Embedder {
  readonly model = 'toy'; calls: string[][] = [];
  async embed(texts: string[]) {
    this.calls.push(texts);
    return { vectors: texts.map((t) => [/refund|money/i, /seat|coworker|colleague/i, /phone/i].map((r) => (r.test(t) ? 1 : 0.01))), tokens: texts.length };
  }
}

test('pieces are whole sentences, stay below the limit, and share one sentence', () => {
  const p = pack('First one here. Second one here. Third one here. Fourth one here.', 36);
  assert.deepEqual(p, ['First one here. Second one here.', 'Second one here. Third one here.', 'Third one here. Fourth one here.']);
});
test('a sentence that is longer than the limit stays whole, and numbers do not end a sentence', () => {
  assert.deepEqual(pack('Connections use TLS 1.3 and never less than that.', 10), ['Connections use TLS 1.3 and never less than that.']);
});
test('a chunk knows its headings, and a new heading closes the deeper ones', () => {
  const c = toChunks('a.md', '# A\nintro\n## B\n### C\nsee c\n## D\nsee d\n');
  assert.deepEqual(c.map((x) => [x.id, x.path.join('/')]), [['a.md#intro', 'A'], ['a.md#b/c', 'A/B/C'], ['a.md#d', 'A/D']]);
});
test('the real handbook: no sentence is lost, ids are unique, metadata is on every chunk', () => {
  const c = toChunks('security-handbook.md', LONG);
  assert.equal(new Set(c.map((x) => x.id)).size, c.length);
  assert.ok(c.every((x) => x.meta.updated === '2026-11-18' && x.text.length <= 600));
  for (const s of ['Each backup is kept for 35 days', 'We never ask for them.', 'we send an email to all other owners.']) assert.ok(c.some((x) => x.text.includes(s)), s);
  assert.ok(!c.some((x) => x.text.includes('audience:')));
});

test('similarity: same direction 1, nothing in common 0, different lengths are an error', () => {
  assert.ok(Math.abs(similarity([1, 2], [2, 4]) - 1) < 1e-9);
  assert.equal(similarity([1, 0], [0, 1]), 0);
  assert.equal(similarity([0, 0], [1, 1]), 0);
  assert.throws(() => similarity([1], [1, 2]), /different lengths/);
});
test('the vector index finds a passage without a shared word', async () => {
  const index = await VectorIndex.build(new ToyEmbedder(), await ingest());
  assert.match((await index.search('How can my coworker join us?', 1))[0]!.passage.text, /seat/);
});
test('the headings are part of what we embed', async () => {
  const e = new ToyEmbedder(); await VectorIndex.build(e, toChunks('a.md', '# Refunds\n## Limit\n14 days.\n'));
  assert.deepEqual(e.calls[0], ['Refunds > Limit\n14 days.']);
});
test('the cache only pays for text that is new, and for the same text once', async () => {
  const inner = new ToyEmbedder(), e = new CachedEmbedder(inner);
  await e.embed(['a', 'b', 'a']); const r = await e.embed(['b', 'c']);
  assert.deepEqual(inner.calls, [['a', 'b'], ['c']]);
  assert.equal(r.vectors.length, 2); assert.equal(r.tokens, 1);
});

const fakeApi = (change: (d: { index: number; embedding: number[] }[]) => unknown[]) => {
  const sizes: number[] = [];
  const f = (async (_u: unknown, init: RequestInit) => {
    const { input } = JSON.parse(String(init.body)) as { input: string[] }; sizes.push(input.length);
    return Response.json({ object: 'list', model: 'm', data: change(input.map((t, index) => ({ object: 'embedding', index, embedding: [t.length] }))), usage: { prompt_tokens: input.length, total_tokens: input.length } });
  }) as unknown as typeof fetch;
  return { f, sizes };
};
test('many texts travel in batches and keep their order, also when the answer is shuffled', async () => {
  const { f, sizes } = fakeApi((d) => d.reverse());
  const r = await new OpenAiEmbedder('test', undefined, { fetch: f, batch: 2 }).embed(['a', 'bb', 'ccc']);
  assert.deepEqual(sizes, [2, 1]);
  assert.deepEqual(r, { vectors: [[1], [2], [3]], tokens: 3 });
});
test('a missing vector stops everything instead of shifting the list', async () => {
  const { f } = fakeApi((d) => d.slice(1));
  await assert.rejects(new OpenAiEmbedder('test', undefined, { fetch: f }).embed(['a', 'b']), /bad_output/);
});
