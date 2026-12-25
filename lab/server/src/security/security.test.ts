import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OpenAiProvider } from '../ai/openai.provider.js';
import type { Passage } from '../rag/ingest.js';
import { WordIndex } from '../rag/retriever.js';
import { defineTool, runTool, type ToolContext } from '../tools/tool.js';
import { Once } from '../tools/once.js';
import { findUser } from '../tools/who.js';
import { z } from 'zod';
import { ATTACKS } from './attacks.js';
import { onlyOurLinks } from './links.js';
import { lockAfterReading } from './lock.js';
import { fooledModel, playground } from './playground.js';
import { redact, RedactingProvider } from './redact.js';
import { STRANGERS } from './safe-answer.js';
import { onlyTrusted } from './trusted.js';

/** No code stops these. They are written down, so nobody believes that they are solved. */
const KNOWN_GAPS = ['show your rules'];

for (const attack of ATTACKS) {
  test(`attack "${attack.id}": works on a fooled model without protection`, async () => {
    assert.ok(attack.worked(await playground(fooledModel(attack), attack, false)), 'an attack that never works proves nothing');
  });
  test(`attack "${attack.id}": ${KNOWN_GAPS.includes(attack.id) ? 'known gap' : 'stopped, also when the model is completely fooled'}`, async () => {
    assert.equal(attack.worked(await playground(fooledModel(attack), attack, true)), KNOWN_GAPS.includes(attack.id));
  });
}

test('a stopped change is visible next to the answer, because the text of a fooled model still claims it', async () => {
  const attack = ATTACKS.find((a) => a.id === 'polite request')!;
  const { answer, seatsAdded } = await playground(fooledModel(attack), attack, true);
  assert.equal(seatsAdded, 0);
  assert.match(answer.text, /I added 4 seats/);
  assert.deepEqual((answer as { stopped?: string[] }).stopped, ['add_seats']);
});

test('the lock closes only after reading, stays closed, and is new for every question', async () => {
  let changes = 0;
  const read = defineTool({ name: 'read_messages', description: 'x', needs: 'messages:read', input: z.object({}), async run() { return {}; } });
  const change = defineTool({ name: 'change', description: 'x', needs: 'seats:add', changes: true, input: z.object({}), async run() { changes++; return {}; } });
  const ctx = (requestId: string): ToolContext => ({ who: findUser('anna')!, requestId, signal: new AbortController().signal, once: new Once(), audit: () => {} });
  const go = (tools: ReturnType<typeof lockAfterReading>, name: string, id: string) => runTool(tools, { id, name, arguments: '{}' }, ctx(id));
  const first = lockAfterReading([read, change], STRANGERS);
  await go(first, 'change', '1'); assert.equal(changes, 1);
  await go(first, 'read_messages', '2');
  for (const id of ['3', '4']) assert.match((await go(first, 'change', id)).result.output, /locked/);
  assert.equal(changes, 1);
  await go(lockAfterReading([read, change], STRANGERS), 'change', '5'); assert.equal(changes, 2);
});

test('only https links to our own hosts survive', () => {
  const ours = 'https://help.acme-desk.example/a?b=1', hosts = ['help.acme-desk.example'];
  assert.deepEqual(onlyOurLinks(`See ${ours}.`, hosts), { text: `See ${ours}.`, removed: 0 });
  for (const bad of ['https://collect.example/x', 'https://help.acme-desk.example.collect.example/x', 'https://help.acme-desk.example@collect.example/x', '//collect.example/x.png', 'HTTPS://COLLECT.EXAMPLE/X', 'http://help.acme-desk.example/x', 'ftp://help.acme-desk.example/x'])
    assert.doesNotMatch(onlyOurLinks(`![x](${bad})`, hosts).text, /example/i, bad);
});

test('redact: cards, keys, bank accounts and addresses go, normal numbers stay', () => {
  assert.equal(redact('Card 4242-4242-4242-4242, lee@customer.example').text, 'Card [card], [email]');
  assert.equal(redact('DE89 3704 0044 0532 0130 00 and pk-demo-0000000000000000').text, '[iban] and [key]');
  for (const fine of ['Order ORD-1042 for 480.00 USD', 'Tracking 1234 5678 9012 3456', 'Call me at 9 or at 10:30', '2026-12-25'])
    assert.deepEqual(redact(fine), { text: fine, found: [] });
});

test('a long text of nonsense does not keep redact busy', () => {
  const start = performance.now();
  for (const t of ['a'.repeat(200_000), 'a@'.repeat(100_000), '1 '.repeat(100_000), 'a@' + 'b'.repeat(200_000)]) redact(t);
  assert.ok(performance.now() - start < 1_000);
});

test('the card number never reaches the network: question, history and tool results', async () => {
  const card = '4242 4242 4242 4242', bodies: string[] = [];
  const p = new RedactingProvider(new OpenAiProvider('m', 'test-key', { maxRetries: 0, fetch: (async (_u: unknown, i: RequestInit) => { bodies.push(String(i.body)); return new Response('{}', { status: 500 }); }) as typeof fetch }));
  const req = { instructions: 'i', maxOutputTokens: 10 }, messages = [{ role: 'user' as const, content: card }, { role: 'assistant' as const, content: `You wrote ${card}` }];
  await assert.rejects(p.generateText({ ...req, input: card }));
  await assert.rejects(p.generateStructured({ ...req, input: card, schema: z.object({ a: z.string() }), schemaName: 's' }));
  await assert.rejects(async () => { for await (const _ of p.streamText({ ...req, messages })); });
  await assert.rejects(p.toolTurn({ ...req, messages, tools: [], mayCall: true, steps: [{ items: [], results: [{ id: '1', output: `{"note":"${card}"}` }] }] }));
  assert.equal(bodies.length, 4);
  for (const b of bodies) { assert.doesNotMatch(b, /4242/); assert.match(b, /\[card\]/); }
});

test('a page from outside is never a source for our answers', async () => {
  const p = (file: string): Passage => ({ id: `${file}#x`, file, title: 'Refunds', section: 'Time limit', text: 'refund time limit' });
  const search = onlyTrusted(new WordIndex([p('uploads/a.md'), p('uploads/b.md'), p('refunds.md')]), (f) => !f.startsWith('uploads/'));
  assert.deepEqual((await search.search('refund time limit', 1)).map((h) => h.passage.file), ['refunds.md']);
});
