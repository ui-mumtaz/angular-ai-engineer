import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import express from 'express';
import type { AiProvider, StructuredRequest } from '../ai/contract.js';
import type { Embedder } from '../rag/embed.js';
import { WordIndex } from '../rag/retriever.js';
import { findUser } from '../tools/who.js';
import { askDocument, completeQuestion } from './document-chat.js';
import { DocumentError, howToRead, openPdf } from './document-pages.js';
import { differentNumbers, lostWords, numbersIn, pagePassages, readPage, type ReadPage } from './document.js';
import { documentRouter } from './document.router.js';

const pdf = await readFile(new URL('../../../media/l27/agreement.pdf', import.meta.url));
/** Answers in the order of the calls, and remembers what was asked. The name of the schema decides which list is used. */
function fake(answers: Record<string, unknown[]>) {
  const seen: StructuredRequest<any>[] = [];
  const provider = { name: 'openai', model: 'fake', generateStructured: async (r: StructuredRequest<any>) => {
    seen.push(r); const list = answers[r.schemaName]!; return { data: list.length > 1 ? list.shift() : list[0], provider: 'openai', model: 'fake', usage: { inputTokens: 10, outputTokens: 5 } };
  } } as unknown as AiProvider;
  return { provider, seen, of: (name: string) => seen.filter((r) => r.schemaName === name) };
}
const reading = (text: string, charts: string[] = []) => ({ text, charts, unreadable: 0 });
const page = (number: number, text: string, by: ReadPage['by'] = 'file', doubts: string[] = []): ReadPage => ({ number, by, text, doubts });
const code = async (data: Uint8Array) => { try { await (await openPdf(data)).close(); } catch (e) { return (e as DocumentError).code; } return 'ok'; };

test('a page with real text is free; a scan and a page with a chart need a model', async () => {
  const doc = await openPdf(pdf);
  assert.deepEqual(doc.pages.map((p) => p.how), ['text', 'read', 'read', 'read']);
  assert.match(doc.pages[0]!.text, /25 seats/); assert.equal(doc.pages[1]!.text, '');
  assert.equal((await doc.draw(2, 400)).type, 'image/png');
  const f = fake({ page_reading: [reading('x')] });
  assert.equal((await readPage(f.provider, doc, doc.pages[0]!)).page.by, 'file');
  assert.equal(f.seen.length, 0);
  await doc.close();
  assert.equal(howToRead('Page 7', 0), 'read'); // a page number is not the content
});

test('files that are not a readable PDF are refused before a model sees them', async () => {
  assert.equal(await code(Buffer.alloc(0)), 'empty');
  assert.equal(await code(Buffer.from('MZ this is a program')), 'not_a_pdf');
  assert.equal(await code(Buffer.from('%PDF-1.7 and then nothing useful')), 'broken');
  assert.equal(await code(Buffer.alloc(10 * 1024 * 1024 + 1)), 'too_big');
});

test('numbers are compared as numbers, and every single one counts', () => {
  assert.deepEqual(numbersIn('Sum: 1,557.00 in 21 days.'), ['1557.00', '21']);
  assert.deepEqual(differentNumbers('Sum 1,557.00', 'Sum: 1557.00.'), []);
  assert.deepEqual(differentNumbers('380.00 and 265.00', '330.00 and 265.00'), ['380.00', '330.00']);
  assert.deepEqual(differentNumbers('2 2', '2'), ['2']);
});

test('two readings that disagree, holes, and lost words become doubts', async () => {
  const doc = await openPdf(pdf);
  const f = fake({ page_reading: [reading('Total 380.00, notice [unreadable] days'), reading('Total 330.00, notice [unreadable] days')] });
  const { page: p, usage } = await readPage(f.provider, doc, doc.pages[1]!);
  assert.deepEqual(p.doubts, ['1 unreadable place', 'two readings disagree about: 380.00, 330.00']);
  assert.deepEqual([f.seen.length, usage.inputTokens, f.seen[0]!.media![0]!.type], [2, 20, 'image/png']);
  const chart = await readPage(fake({ page_reading: [reading('Your last six months')] }).provider, doc, doc.pages[2]!);
  assert.match(chart.page.doubts.join(), /missing words: we, plan/); // the file has real text there, so we notice what the model left out
  assert.deepEqual(lostWords('One two', 'TWO, one!'), []);
  await doc.close();
});

test('a passage stays on its page, and its id says which one', () => {
  const all = pagePassages('a.pdf', 'A', [page(1, 'One.'), page(2, `${'x'.repeat(500)}\n${'y'.repeat(500)}`), page(3, '')]);
  assert.deepEqual(all.map((p) => [p.id, p.section]), [['a.pdf#page-1', 'Page 1'], ['a.pdf#page-2-1', 'Page 2'], ['a.pdf#page-2-2', 'Page 2']]);
});

test('the first question needs no rewriting, and later ones see at most three turns', async () => {
  const f = fake({ complete_question: [{ question: 'When is the training?' }] });
  assert.deepEqual(await completeQuestion(f.provider, [], 'When?'), { question: 'When?', tokens: 0 });
  assert.equal(f.seen.length, 0);
  await completeQuestion(f.provider, Array.from({ length: 9 }, (_, i) => ({ question: `q${i}`, answer: 'a' })), 'When is it?');
  assert.deepEqual(f.seen[0]!.input.match(/q\d/g), ['q6', 'q7', 'q8']);
});

const pages = [page(1, 'Training costs 380.00 in total.', 'model'), page(2, 'A notice must arrive [unreadable] days before the end of the agreement.', 'model', ['1 unreadable place'])];
const index = new WordIndex(pagePassages('a.pdf', 'A', pages));
const nothing = { found: false, answer: '', citations: [] };

test('a source says its page, and whether a model has read it', async () => {
  const f = fake({ knowledge_answer: [{ found: true, answer: '380 USD.', citations: [{ source: 1, quote: 'Training costs 380.00 in total.' }] }] });
  const a = await askDocument(f.provider, index, pages, [], 'What does the training cost?');
  assert.deepEqual([a.outcome, a.sources], ['answered', [{ page: 1, quote: 'Training costs 380.00 in total.', readByModel: true, doubts: [] }]]);
});

test("a rewritten question that finds nothing gets a second try in the customer's own words", async () => {
  const f = fake({ complete_question: [{ question: 'When does the training notice end?' }], knowledge_answer: [nothing, { found: true, answer: 'In writing.', citations: [{ source: 1, quote: 'A notice must arrive' }] }] });
  const a = await askDocument(f.provider, index, pages, [{ question: 'q', answer: 'a' }], 'When must the notice arrive?');
  assert.deepEqual([a.outcome, a.searched, f.of('knowledge_answer').length], ['answered', 'When must the notice arrive?', 2]);
});

test('"not found" on a page with a hole sends the customer to the original', async () => {
  const a = await askDocument(fake({ knowledge_answer: [nothing] }).provider, index, pages, [], 'How many days before the end must a notice arrive?');
  assert.equal(a.outcome, 'not_found'); assert.match(a.text, /page 2 is hard to read/);
});

test('over HTTP: upload, ask, compare; and nobody else can open the document', async () => {
  let user = findUser('anna')!;
  const f = fake({ page_reading: [reading('Training costs 380.00 in total.')], knowledge_answer: [{ found: true, answer: '380 USD.', citations: [{ source: 1, quote: 'Training costs 380.00 in total.' }] }] });
  const embedder: Embedder = { model: 'fake', embed: async (t) => ({ vectors: t.map((x) => [x.includes('raining') ? 1 : 0, 0.1]), tokens: 1 }) };
  const server = express().use('/api/scans', documentRouter(f.provider, embedder, () => user)).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://localhost:${(server.address() as AddressInfo).port}/api/scans`;
  const ask = (id: string, body: object) => fetch(`${base}/${id}/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  try {
    assert.equal((await fetch(base, { method: 'POST', body: 'no pdf' })).status, 400);
    const up = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: new Uint8Array(pdf) }), doc = await up.json() as any;
    assert.deepEqual([up.status, doc.pages.map((p: ReadPage) => p.by)], [201, ['file', 'model', 'model', 'model']]);
    const answer = await (await ask(doc.id, { question: 'What does the training cost?' })).json() as any;
    assert.equal(answer.outcome, 'answered'); assert.ok(answer.sources[0].page > 1);
    assert.equal((await fetch(`${base}/${doc.id}/pages/2`)).headers.get('content-type'), 'image/png');
    assert.equal((await fetch(`${base}/${doc.id}/pages/99`)).status, 404);
    assert.equal((await ask(doc.id, { question: 'x', turns: [] })).status, 400); // nobody sends us a made-up conversation
    user = findUser('cara')!;
    assert.equal((await ask(doc.id, { question: 'What does the training cost?' })).status, 404);
    assert.equal((await fetch(`${base}/${doc.id}/pages/2`)).status, 404);
  } finally { server.close(); server.closeAllConnections(); }
});
