/** Lesson 16 runs. Usage: npm run l16 -- <naive | parse | bad>  (no key, no database)   |   <table>  (your OpenAI key)   |   <load | ask>  (database and your OpenAI key). */
import { readFile } from 'node:fs/promises';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { loadConfig } from '../src/config.js';
import { connect, migrate } from '../src/db/db.js';
import { Documents, toUploadPassages } from '../src/knowledge/documents.js';
import { kindOf, LIMITS } from '../src/knowledge/parse.js';
import { parseSafely } from '../src/knowledge/parse-safely.js';
import { askKnowledge } from '../src/rag/ask.js';
import { PUBLIC } from '../src/rag/access.js';
import { toChunks } from '../src/rag/chunk.js';
import { OpenAiEmbedder } from '../src/rag/embed.js';
import { ingest, type Passage } from '../src/rag/ingest.js';
import { HybridIndex } from '../src/rag/hybrid.js';
import { PgIndex } from '../src/rag/pg-index.js';
import { findUser } from '../src/tools/who.js';
import { similarity, textFor } from '../src/rag/vector-index.js';

const read = async (f: string) => new Uint8Array(await readFile(new URL(`../../knowledge-upload/${f}`, import.meta.url)));
const dana = findUser('dana')!; // since lesson 18, somebody has to ask: a member of our team
const PDF = 'service-agreement.pdf', WORD = 'import-guide.docx';
const open = () => { const pool = connect(), e = new OpenAiEmbedder(loadConfig().OPENAI_API_KEY!.reveal()), index = new PgIndex(pool, e), hybrid = new HybridIndex(pool, e); return { pool, index, search: { search: (q: string, n: number) => hybrid.meaning(dana, q, n) }, docs: new Documents(pool, index) }; };

const runs: Record<string, () => Promise<void>> = {
  /** What you get when you only take all letters out of the PDF, one page after the other. */
  async naive() {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const pdf = await getDocument({ data: await read(PDF), verbosity: 0 }).promise;
    let all = '';
    for (let n = 1; n <= pdf.numPages; n++) all += (await (await pdf.getPage(n)).getTextContent()).items.map((i) => ('str' in i ? i.str + (i.hasEOL ? '\n' : '') : '')).join('');
    const at = all.indexOf('does not apply where the law'); console.log(all.slice(at, at + 420));
  },
  async parse() {
    for (const f of [PDF, WORD]) {
      const chunks = toUploadPassages(`upload/${f}`, f, await parseSafely(kindOf(f, await read(f)), await read(f)));
      console.log(`${f}: ${chunks.length} passages`);
      for (const c of chunks) console.log(`${String(c.text.length).padStart(5)}  ${c.meta.page ? `page ${c.meta.page}  ` : ''}${c.section}\n         ${c.text.replace(/\s+/g, ' ').slice(0, 90)}…`);
    }
  },
  async bad() {
    const bomb = Buffer.from(await read(WORD)); bomb.writeUInt32LE(900 * 1024 * 1024, bomb.indexOf(Buffer.from([0x50, 0x4b, 1, 2])) + 24);
    const files: [string, Uint8Array][] = [['scanned-note.pdf', await read('scanned-note.pdf')], ['program.pdf', Buffer.from('MZ this is a program')], ['photo.jpg', Buffer.from('x')], ['cut-off.pdf', (await read(PDF)).slice(0, 9000)], ['bomb.docx', bomb], ['empty.md', Buffer.from('')], ['old-encoding.md', Buffer.from('Größe', 'latin1')]];
    for (const [name, data] of files) {
      const t = performance.now(), r = await (async () => parseSafely(kindOf(name, data), data))().then(() => 'accepted', (e: { code: string; message: string }) => `${e.code.padEnd(8)} ${e.message}`);
      console.log(`${name.padEnd(17)} ${r}  (${Math.round(performance.now() - t)} ms)`);
    }
    console.log(`limits: ${LIMITS.bytes / 1024 / 1024} MB, ${LIMITS.unpacked / 1024 / 1024} MB unpacked, ${LIMITS.pages} pages, ${LIMITS.passages} passages, ${LIMITS.parseMs / 1000} s`);
  },
  /** One question about one row: how close is the complete table, and how close is the row alone? */
  async table() {
    const chunks = toUploadPassages('g', 'g', await parseSafely('word', await read(WORD))), e = new OpenAiEmbedder(loadConfig().OPENAI_API_KEY!.reveal());
    for (const q of ['How do I have to write the date in my import file?', 'Which columns can my import file have?']) {
      const { vectors: [v, ...all] } = await e.embed([q, ...chunks.map(textFor)]); console.log(q);
      chunks.map((c, i) => ({ id: c.id.slice(2), s: similarity(v!, all[i]!) })).sort((a, b) => b.s - a.s).slice(0, 6).forEach((x) => console.log(`  ${x.s.toFixed(2)}  ${x.id}`));
    }
  },
  /** Our own pages first, then two uploads. */
  async load() {
    const { pool, index, docs } = open();
    try {
      console.log('new migrations:', (await migrate(pool)).join(', ') || 'none');
      const own = new Map<string, Passage[]>(), long = 'security-handbook.md';
      for (const p of await ingest()) own.set(p.file, [...(own.get(p.file) ?? []), p]);
      own.set(long, toChunks(long, await readFile(new URL(`../../knowledge-long/${long}`, import.meta.url), 'utf8')));
      let tokens = 0; for (const [f, p] of own) tokens += (await index.save(f, p, PUBLIC)).tokens;
      console.log(`own pages   ${own.size} documents, ${tokens} tokens`);
      for (const f of [PDF, WORD, WORD]) { const t = performance.now(), d = await docs.add(dana, f, await read(f)); console.log(`upload      ${d.title}: ${d.passages} passages, changed ${d.changed}, ${d.tokens} tokens, ${Math.round(performance.now() - t)} ms`); }
    } finally { await pool.end(); }
  },
  async ask() {
    const { pool, search } = open(), c = loadConfig(), p = new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal());
    try {
      for (const q of ['The application was down for half a day last month. Do we get money back?', 'How do I have to write the date in my import file?', 'How much time do we have if you change the contract?', 'Who won the football game yesterday?']) {
        const t = performance.now(), r = await askKnowledge(p, search, q);
        console.log(`question  ${q}\nfound     ${r.hits.map((h) => h.passage.id).join(', ')}\noutcome   ${r.outcome}  in ${r.usage?.inputTokens} out ${r.usage?.outputTokens}  ${Math.round(performance.now() - t)} ms\nanswer    ${r.text}`);
        for (const x of r.citations) console.log(`source    ${x.title}: ${x.section}  "${x.quote}"`); console.log();
      }
    } finally { await pool.end(); }
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
