/** Lesson 14 runs. Usage: npm run l14 -- <numbers | pairs | recall | cut | weather | cache | ask>  (real OpenAI calls)   |   <chunks>  (no model, no key). */
import { readFile } from 'node:fs/promises';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { loadConfig } from '../src/config.js';
import { askKnowledge } from '../src/rag/ask.js';
import { toChunks } from '../src/rag/chunk.js';
import { CachedEmbedder, OpenAiEmbedder } from '../src/rag/embed.js';
import { ingest, type Passage } from '../src/rag/ingest.js';
import { WordIndex, type Retriever } from '../src/rag/retriever.js';
import { similarity, VectorIndex } from '../src/rag/vector-index.js';
import { QUESTIONS } from './l13-questions.js';
import { HANDBOOK } from './l14-questions.js';

const file = 'security-handbook.md', LONG = (await readFile(new URL(`../../knowledge-long/${file}`, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
const passages = await ingest();
const embedder = () => new OpenAiEmbedder(loadConfig().OPENAI_API_KEY!.reveal());
const f = (n: number) => n.toFixed(2);

const runs: Record<string, () => Promise<void>> = {
  async chunks() { const c = toChunks(file, LONG); console.log(`${c.length} chunks, longest ${Math.max(...c.map((x) => x.text.length))} characters`); for (const x of c) console.log(`${String(x.text.length).padStart(4)}  ${x.path.slice(1).join(' > ') || '(intro)'}  ${x.id.match(/-\d$/)?.[0] ?? ''}`); },
  async numbers() { const { vectors: [v], tokens } = await embedder().embed(['How can my coworker join us?']); console.log(`${v!.length} numbers, ${tokens} tokens\n[${v!.slice(0, 5).map((n) => n.toFixed(4)).join(', ')}, …]`); },
  async pairs() {
    const a = 'How can my coworker join us?', others = ['Invite a colleague', 'How can my colleague join us?', 'How can my coworker leave us?', 'Download a receipt', 'The weather is nice today.', 'Wie kann mein Kollege mitmachen?'];
    const { vectors: [q, ...v] } = await embedder().embed([a, ...others]); console.log(a);
    v.forEach((x, i) => console.log(`  ${f(similarity(q!, x))}  ${others[i]}`));
  },
  async recall() {
    const e = new CachedEmbedder(embedder()), kinds: [string, Retriever][] = [['words', new WordIndex(passages)], ['meaning', await VectorIndex.build(e, passages)], ['meaning, text without headings', await VectorIndex.build(e, passages, (p) => p.text)]];
    for (const [name, index] of kinds) for (const list of ['ours', 'theirs'] as const) {
      let first = 0, top3 = 0; const missed: string[] = [];
      for (const q of QUESTIONS) { const at = (await index.search(q[list], 3)).findIndex((h) => h.passage.id === q.id); if (at === 0) first++; if (at >= 0) top3++; else missed.push(q[list]); }
      console.log(`${name.padEnd(31)} ${list.padEnd(7)} first ${String(first).padStart(2)}/12   first three ${String(top3).padStart(2)}/12`);
      if (name === 'meaning') for (const m of missed) console.log(`    missed: ${m}`);
    }
  },
  /** The same document, cut in four ways. A hit counts only if the proof is complete in one of the first three pieces. */
  async cut() {
    const e = new CachedEmbedder(embedder()), body = LONG.replace(/^---[\s\S]*?---\n/, '');
    const fixed = (n: number): Passage[] => Array.from({ length: Math.ceil(body.length / n) }, (_, i) => ({ id: `${n}-${i}`, file, title: '', section: '', text: body.slice(i * n, (i + 1) * n) }));
    const plain = (p: Passage) => p.text;
    for (const [name, list, text] of [['whole document', fixed(1e6), plain], ['every 1000 characters', fixed(1000), plain], ['every 200 characters', fixed(200), plain], ['headings and sentences', toChunks(file, LONG), undefined]] as const) {
      const index = await VectorIndex.build(e, list, text); let first = 0, top3 = 0, sent = 0; const missed: string[] = [];
      for (const { q, proof } of HANDBOOK) { const hits = await index.search(q, 3); sent += hits.reduce((n, h) => n + h.passage.text.length, 0); const at = hits.findIndex((h) => h.passage.text.replace(/\s+/g, ' ').includes(proof)); if (at === 0) first++; if (at >= 0) top3++; else missed.push(q); }
      const broken = HANDBOOK.filter(({ proof }) => !list.some((p) => p.text.replace(/\s+/g, ' ').includes(proof))).length;
      console.log(`${name.padEnd(23)} ${String(list.length).padStart(3)} pieces   first ${String(first).padStart(2)}/12   first three ${String(top3).padStart(2)}/12   cut through ${broken}   sent ${Math.round(sent / HANDBOOK.length)} characters`);
      if (name.startsWith('head')) for (const m of missed) console.log(`    missed: ${m}`);
    }
  },
  async weather() {
    const index = await VectorIndex.build(new CachedEmbedder(embedder()), passages);
    for (const q of ['How can my coworker join us?', 'Is anybody there on Sunday?', 'My script gets blocked when it is too fast.', 'What will the weather be like tomorrow?', 'Which refund limit does your competitor have?']) { const [h] = await index.search(q, 1); console.log(`${f(h!.score)}  ${h!.passage.id.padEnd(34)} ${q}`); }
  },
  async cache() {
    const saved = new Map<string, number[]>(), e = new CachedEmbedder(embedder(), saved);
    console.log(`first run     ${passages.length} passages, ${(await VectorIndex.build(e, passages)).tokens} tokens`);
    console.log(`second run    nothing changed, ${(await VectorIndex.build(e, passages)).tokens} tokens`);
    const edited = passages.map((x) => (x.id === 'refunds.md#time-limit' ? { ...x, text: x.text.replace('30 days', '45 days') } : x));
    console.log(`one sentence  1 passage changed, ${(await VectorIndex.build(e, edited)).tokens} tokens`);
  },
  async ask() {
    const c = loadConfig(), p = new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal()), index = await VectorIndex.build(embedder(), passages);
    for (const q of ['How can my coworker join us?', 'Is anybody there on Sunday?', 'What will the weather be like tomorrow?']) {
      const r = await askKnowledge(p, index, q);
      console.log(`question  ${q}\nfound     ${r.hits.map((h) => `${h.passage.id} (${f(h.score)})`).join(', ')}\noutcome   ${r.outcome}\nanswer    ${r.text}`);
      for (const x of r.citations) console.log(`source    ${x.title}: ${x.section}  "${x.quote}"`); console.log();
    }
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
