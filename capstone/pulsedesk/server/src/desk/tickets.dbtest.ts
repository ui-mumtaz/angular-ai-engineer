/** Needs the database. Run: npm run test:db */
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { STAFF } from '../rag/access.js';
import { PgIndex } from '../rag/pg-index.js';
import { freshDatabase, ScriptedModel, startDesk, WordEmbedder } from '../testing/parts.js';

let pool: pg.Pool, drop: () => Promise<void>;
before(async () => { ({ pool, drop } = await freshDatabase('test_tickets')); });
beforeEach(async () => { await pool.query('truncate tickets, usage_events cascade'); });
after(() => drop());
const TRIAGE = { ticket_triage: { category: 'billing', priority: 'high', summary: 'Charged twice.', customerSentiment: 'angry', refundRequested: true, needsHumanApproval: true, orderId: null } };
const write = (text: string, requestId = randomUUID()) => ({ text, requestId });

test('a ticket is saved at once and sorted a moment later. The customer never sees our words about them', async () => {
  const d = await startDesk(pool, [new ScriptedModel('openai', [], TRIAGE)]), anna = await d.as('anna'), body = write('You charged me twice!!!');
  const a = await anna.send('POST', '/api/tickets', body), b = await anna.send('POST', '/api/tickets', body);
  assert.deepEqual([a.status, a.body.id], [201, b.body.id]); await d.idle();
  const mine = (await anna.send('GET', '/api/tickets')).body; assert.equal(mine.length, 1); assert.deepEqual(Object.keys(mine[0]).sort(), ['at', 'id', 'source', 'status', 'text']);
  const [t] = (await (await d.as('dana')).send('GET', '/api/inbox')).body; assert.deepEqual([t.customer, t.askedBy, t.priority, t.sentiment], ['Alder Studio', 'Anna', 'high', 'angry']);
  await d.stop();
});
test('no model: the ticket is still there, and three tries are enough', async () => {
  const m = new ScriptedModel(), d = await startDesk(pool, [m]), anna = await d.as('anna');
  await anna.send('POST', '/api/tickets', write('Help')); await d.idle(); for (let i = 0; i < 4; i++) await d.tickets.triageOpen();
  const [t] = (await (await d.as('dana')).send('GET', '/api/inbox')).body; assert.deepEqual([t.text, t.priority], ['Help', null]); assert.equal(m.structured.length, 3);
  await d.stop();
});
test('answer, and answer back: the side comes from the session', async () => {
  const d = await startDesk(pool, [new ScriptedModel('openai', [], TRIAGE)]), anna = await d.as('anna'), dana = await d.as('dana'), cara = await d.as('cara');
  const n = (await anna.send('POST', '/api/tickets', write('Help'))).body.id.slice(2), path = `/api/tickets/${n}/replies`; await d.idle();
  assert.equal((await dana.send('POST', path, { ...write('We look at it.'), usedDraft: true })).status, 201);
  assert.equal((await anna.send('GET', '/api/tickets')).body[0].status, 'answered');
  await anna.send('POST', path, write('Thank you, one more thing.'));
  assert.deepEqual((await anna.send('GET', path)).body.map((r: any) => [r.author, r.fromTeam]), [['dana', true], ['anna', false]]);
  assert.equal((await anna.send('GET', '/api/tickets')).body[0].status, 'open');
  assert.equal((await cara.send('GET', path)).status, 404); assert.equal((await cara.send('POST', path, write('I read this'))).status, 404);
  await d.stop();
});
test('a draft sees what the customer may see: an internal page of our team never gets into it', async () => {
  const index = new PgIndex(pool, new WordEmbedder());
  await index.save('staff/secret.md', [{ id: 'staff/secret.md#x', file: 'staff/secret.md', title: 'Goodwill refund rules', section: 'Refund limit', text: 'Internal: a refund is possible for 60 days if the customer gets angry.' }], STAFF);
  const quote = 'A charge can be refunded within 14 days of the payment.', m = new ScriptedModel('openai', [], { ...TRIAGE, knowledge_answer: (req: any) => ({ found: true, answer: 'You have 14 days.', citations: [{ source: Number(/number="(\d)"[^>]*Time limit/.exec(req.input)?.[1] ?? 9), quote }] }) });
  const d = await startDesk(pool, [m]), dana = await d.as('dana');
  const n = (await (await d.as('anna')).send('POST', '/api/tickets', write('How many days do I have for a refund? What is the refund limit?'))).body.id.slice(2);
  assert.match(JSON.stringify((await dana.send('GET', '/api/documents')).body), /secret/); // Dana herself may read it
  const draft = (await dana.send('POST', `/api/tickets/${n}/draft`)).body;
  assert.deepEqual([draft.found, draft.sources[0].quote], [true, quote]); assert.doesNotMatch(m.structured.map((s) => s.input).join(), /Internal/);
  assert.equal((await dana.send('GET', `/api/tickets/${n}/replies`)).body.length, 0); // nothing was sent
  await d.stop();
});
