import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import type { AiProvider } from '../ai/contract.js';
import { MockClaudeProvider } from '../ai/mock-claude.provider.js';
import { createApp } from '../http/app.js';
import type { Retriever } from '../rag/retriever.js';
import { findUser, type Who } from '../tools/who.js';
import { MOCK_TRIAGE } from '../triage/triage.schema.js';
import { toUploadPassages, uploadName, type Documents } from './documents.js';
import { kindOf, LIMITS, parse, UploadError } from './parse.js';
import { parseSafely } from './parse-safely.js';
import { exactQuote } from './quote.js';
import { knowledgeRoutes } from './routes.js';

const sample = async (f: string) => new Uint8Array(await readFile(new URL(`../../../knowledge-upload/${f}`, import.meta.url)));
const anna = findUser('anna')!;
const code = (c: string) => (e: unknown) => e instanceof UploadError && e.code === c;
const bytes = (s: string) => new TextEncoder().encode(s);

test('the ending and the first bytes have to agree', async () => {
  assert.equal(kindOf('Guide.DOCX', await sample('import-guide.docx')), 'word');
  assert.throws(() => kindOf('tool.exe', bytes('MZ')), code('type'));
  assert.throws(() => kindOf('tool.pdf', bytes('MZ this is a program')), code('type'));
  assert.throws(() => kindOf('a.md', new Uint8Array([35, 0, 1])), code('type'));
  assert.throws(() => kindOf('a.pdf', new Uint8Array()), code('empty'));
});
test('PDF: headings come back, headers and footers are gone, and a section may cross a page', async () => {
  const p = await parse('pdf', await sample('service-agreement.pdf'));
  assert.equal(p.pages!.length, 3);
  assert.doesNotMatch(p.text, /Confidential|version 3|of 3/);
  const chunks = toUploadPassages('upload/a.pdf', 'a.pdf', p);
  assert.deepEqual(chunks.find((c) => c.section === '3. Credits')!.meta, { page: '1' });
  const last = chunks.find((c) => c.section === '8. Changes')!; // its heading is on page 2, its text on page 3
  assert.match(last.text, /^We can change this agreement with a notice of 60 days/);
  assert.equal(last.meta.page, '3');
  assert.ok(chunks.every((c) => c.title === 'Service agreement for the Team plan'));
});
test('Word: headings stay headings, and every table row knows the names of its columns', async () => {
  const chunks = toUploadPassages('upload/g.docx', 'g.docx', await parse('word', await sample('import-guide.docx')));
  assert.deepEqual(chunks.map((c) => c.section), ['Import guide', 'Prepare your file', 'Columns that we understand', 'title', 'due', 'owner', 'state', 'Start the import', 'Undo an import']);
  assert.deepEqual([chunks[4]!.id, chunks[4]!.text], ['upload/g.docx#columns-that-we-understand/due', 'Column: due; What it means: Date in the form year-month-day; Example: 2026-12-31.']);
  assert.match(chunks[2]!.text, /Column: due; What it means: Date in the form year-month-day; Example: 2026-12-31\./);
});
test('a scan has no text, and we say so', async () => { await assert.rejects(parse('pdf', await sample('scanned-note.pdf')), code('no_text')); });
test('a damaged file is an answer, not a crash', async () => {
  await assert.rejects(parse('pdf', bytes('%PDF-1.7 and then nothing')), code('broken'));
  await assert.rejects(parse('word', bytes('PK\x03\x04 and then nothing')), code('too_long')); // no table of contents: we can't know the size, so we don't open it
  await assert.rejects(parse('markdown', new Uint8Array([72, 252, 228])), code('broken'));
});
test('a small Word file that would unpack to a huge one is never unpacked', async () => {
  const zip = Buffer.from(await sample('import-guide.docx')), first = zip.indexOf(Buffer.from([0x50, 0x4b, 1, 2]));
  zip.writeUInt32LE(LIMITS.unpacked + 1, first + 24);
  await assert.rejects(parse('word', zip), code('too_long'));
});
test('a file that takes too long, or kills its thread, costs only that thread', async () => {
  const js = (s: string) => new URL(`data:text/javascript,${encodeURIComponent(s)}`);
  await assert.rejects(parseSafely('pdf', bytes('x'), { ms: 100, file: js('for(;;);') }), code('slow'));
  await assert.rejects(parseSafely('pdf', bytes('x'), { file: js('process.exit(1)') }), code('broken'));
  assert.equal((await parseSafely('markdown', bytes('# A\n\nHello there.'))).text, '# A\n\nHello there.');
});
test('an uploaded file can never take the name of our own page', () => {
  assert.equal(uploadName(anna, 'refunds.md'), 'cus_a/refunds.md');
  assert.equal(uploadName(anna, '../../refunds.md'), 'cus_a/refunds.md');
  assert.equal(uploadName(anna, 'C:\\Users\\me\\Über uns.pdf'), 'cus_a/Über uns.pdf');
});
test('two sections with the same heading get two ids, also without Latin letters', () => {
  const ids = (text: string) => toUploadPassages('upload/a.md', 'a.md', { text }).map((c) => c.id);
  assert.deepEqual(ids('# A\n## Note\none\n## Note\ntwo\n'), ['upload/a.md#note', 'upload/a.md#note~2']);
  assert.equal(new Set(ids('# मदद\n## भुगतान\nएक\n## खाता\nदो\n')).size, 2);
});
test('text without a single dot is still cut, and a huge document is refused', () => {
  assert.ok(toUploadPassages('f', 'f', { text: `# A\n${'word '.repeat(2000)}` }).every((c) => c.text.length <= 4000));
  assert.throws(() => toUploadPassages('f', 'f', { text: '# A\n## B\ntext\n'.repeat(LIMITS.passages + 1) }), code('too_long'));
});
test('the quote on the screen has the words of the document, not those of the model', () => {
  assert.equal(exactQuote("Other members can’t\nsend a request (yet).", "other members can't send a request (yet)."), "Other members can’t\nsend a request (yet).");
  assert.equal(exactQuote('something else', 'not in there'), undefined);
});

async function withRoutes(documents: Partial<Documents>, fn: (base: string) => Promise<void>, data: unknown = {}, log: (line: string) => void = () => {}, who: Who | null = anna) {
  const retriever: Retriever = { search: async () => [{ score: 1, passage: { id: 'a.md#x', file: 'a.md', title: 'A', section: 'X', text: 'The limit is\n30 days.' } }] };
  const provider = { generateStructured: async () => ({ data, provider: 'openai', model: 'fake', usage: { inputTokens: 1, outputTokens: 1 } }) } as unknown as AiProvider;
  const server = createApp(new MockClaudeProvider(MOCK_TRIAGE), undefined, log, undefined, knowledgeRoutes(provider, documents as Documents, { for: () => retriever }, () => who ?? undefined)).listen(0);
  await new Promise((r) => server.once('listening', r));
  try { await fn(`http://localhost:${(server.address() as AddressInfo).port}/api`); } finally { server.close(); }
}
const upload = (base: string, body: BodyInit, name = 'a.md') => fetch(`${base}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'x-file-name': encodeURIComponent(name) }, body });

test('upload: the name survives, and a problem becomes a clear answer', async () => {
  let got = '';
  const add = async (_: Who, name: string, data: Uint8Array) => { kindOf(name, data); got = name; return { file: `upload/${name}`, title: 'T', kind: 'markdown' as const, passages: 1, changed: true, tokens: 1 }; };
  await withRoutes({ add }, async (base) => {
    assert.equal((await upload(base, '# T', 'Über uns.md')).status, 201); assert.equal(got, 'Über uns.md');
    const wrong = await upload(base, 'MZ', 'tool.exe');
    assert.equal(wrong.status, 422); assert.equal((await wrong.json() as { code: string }).code, 'type');
    const big = await upload(base, new Uint8Array(LIMITS.bytes + 1));
    assert.equal(big.status, 413); assert.match((await big.json() as { message: string }).message, /5 MB/);
    assert.equal((await fetch(`${base}/documents`, { method: 'POST', body: 'text' })).status, 400);
  });
});
test('an unknown error tells the browser nothing about our server', async () => {
  await withRoutes({ list: async () => { throw new Error('password=secret at C:/server'); } }, async (base) => {
    const r = await fetch(`${base}/documents`); assert.equal(r.status, 503); assert.doesNotMatch(await r.text(), /secret|server/);
  });
});
test('ask: the citation carries the exact words and an id that opens the source', async () => {
  const documents = { passage: async (_: Who, id: string) => (id === 'upload/a b.md#x/y' ? { id } as never : undefined) };
  await withRoutes(documents, async (base) => {
    const r = await fetch(`${base}/knowledge/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"question":"How long?"}' });
    assert.deepEqual(await r.json(), { outcome: 'answered', text: '30 days.', citations: [{ id: 'a.md#x', title: 'A', section: 'X', quote: 'The limit is\n30 days.' }] });
    assert.equal((await fetch(`${base}/passages/${encodeURIComponent('upload/a b.md#x/y')}`)).status, 200);
    assert.equal((await fetch(`${base}/passages/nope`)).status, 404);
  }, { found: true, answer: '30 days.', citations: [{ source: 1, quote: 'the limit is 30 days.' }] });
});
test('the log has the pattern of the address, and never the name of a file', async () => {
  const lines: string[] = [];
  await withRoutes({ passage: async () => undefined }, async (base) => { await fetch(`${base}/passages/secret-merger.pdf`); await new Promise((r) => setTimeout(r, 20)); }, {}, (l) => lines.push(l));
  assert.match(lines[0]!, /GET \/api\/passages\/:id status=404/); assert.doesNotMatch(lines[0]!, /merger/);
});
test('without a session, nothing works, and without the permission, no upload', async () => {
  let calls = 0; const documents = { list: async () => { calls++; return []; }, passage: async () => { calls++; return undefined; }, add: async () => { calls++; throw new Error(); } };
  const all = (base: string) => Promise.all([fetch(`${base}/documents`), fetch(`${base}/passages/x`), upload(base, '# T'), fetch(`${base}/knowledge/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"question":"Q?"}' })].map(async (r) => (await r).status));
  await withRoutes(documents, async (base) => { assert.deepEqual(await all(base), [401, 401, 401, 401]); }, {}, undefined, null);
  assert.equal(calls, 0);
  await withRoutes(documents, async (base) => { assert.equal((await upload(base, '# T')).status, 403); }, {}, undefined, findUser('ben')); assert.equal(calls, 0);
});
