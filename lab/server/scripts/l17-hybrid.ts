/** Lesson 17 runs, on top of the documents of l16. Usage: npm run l17 -- <load | code | measure | many | filter | ask>  (database and your OpenAI key)   |   <sentence | down>  (only the database). */
import { readFile } from 'node:fs/promises';
import type { Usage } from '../src/ai/contract.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { costUsd } from '../src/ai/pricing.js';
import { loadConfig } from '../src/config.js';
import { connect, migrate } from '../src/db/db.js';
import { PUBLIC, STAFF } from '../src/rag/access.js';
import { askKnowledge } from '../src/rag/ask.js';
import { toChunks } from '../src/rag/chunk.js';
import { CachedEmbedder, OpenAiEmbedder, type Embedder } from '../src/rag/embed.js';
import { fuse, HybridIndex, type HybridOptions } from '../src/rag/hybrid.js';
import { ModelReranker } from '../src/rag/hybrid-rerank.js';
import { PgIndex } from '../src/rag/pg-index.js';
import type { Hit } from '../src/rag/retriever.js';
import { findUser } from '../src/tools/who.js';
import { CASES, type Case } from './l17-questions.js';

const pool = connect(), saved = new Map<string, number[]>();
const embedder = () => new CachedEmbedder(new OpenAiEmbedder(loadConfig().OPENAI_API_KEY!.reveal()), saved);
const index = (o: HybridOptions = {}) => new HybridIndex(pool, embedder(), o);
const dana = findUser('dana')!; // since lesson 18, somebody has to ask: a member of our team
const NONE: Embedder = { model: 'none', embed: async () => { throw new Error('the provider is down'); } };
const show = (hits: Hit[], digits = 3) => { if (!hits.length) console.log('    nothing'); for (const h of hits) console.log(`    ${h.score.toFixed(digits)}  ${h.passage.id}`); };
const right = (c: Case) => (h: Hit) => c.ids?.includes(h.passage.id) || (!!c.proof && h.passage.text.replace(/\s+/g, ' ').includes(c.proof));

const runs: Record<string, () => Promise<void>> = {
  async load() {
    console.log('new migrations:', (await migrate(pool)).join(', ') || 'none');
    const i = new PgIndex(pool, embedder());
    for (const f of ['error-codes.md', 'release-notes.md', 'staff-refunds.md']) { const r = await i.save(f, toChunks(f, await readFile(new URL(`../../knowledge-more/${f}`, import.meta.url), 'utf8')), f.startsWith('staff-') ? STAFF : PUBLIC); console.log(`${f.padEnd(18)} changed ${r.changed}, ${r.tokens} tokens`); }
    console.log((await pool.query('select count(distinct file)::int documents, count(*)::int passages, count(words)::int "with words" from passages')).rows[0]);
  },
  /** The same code, asked in two searches. */
  async code() {
    const i = index();
    for (const q of ['E4017', 'I tried to import our customer list and now there is a red box with E4017. What do I have to do with my file?', 'error 4018']) {
      console.log(q); console.log('  words'); show(await i.words(dana, q, 3)); console.log('  meaning'); show(await i.meaning(dana, q, 3)); console.log('  both'); show(await i.both(dana, q, 3), 4);
    }
  },
  /** Why a whole sentence finds nothing, if every word has to be there. */
  async sentence() {
    const q = CASES.find((c) => c.group === 'code in a sentence')!.q, i = new HybridIndex(pool, NONE);
    console.log(q); console.log((await pool.query(`select plainto_tsquery('english', $1)::text q`, [q])).rows[0].q);
    console.log('  every word'); show(await i.words(dana, q, 3, 'all')); console.log('  one word is enough'); show(await i.words(dana, q, 3));
  },
  /** All questions, all steps. The questions were written before the first run. */
  async measure() {
    const c = loadConfig(), used: Usage[] = [], ms: number[] = [], wordMs: number[] = [], problems: string[] = [];
    const inner = new ModelReranker(new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal()), { timeoutMs: 20_000, onUsage: (u) => used.push(u) });
    const timed = { rerank: async (q: string, h: readonly Hit[]) => { const t = performance.now(); try { return await inner.rerank(q, h); } finally { ms.push(performance.now() - t); } } };
    const plain = index(), again = index({ reranker: timed, onProblem: (p) => problems.push(p) });
    await embedder().embed(CASES.map((x) => x.q)); // all questions in one request
    const steps: [string, (q: string) => Promise<Hit[]>][] = [
      ['words, all of them', (q) => plain.words(dana, q, 10, 'all')],
      ['words, any of them', async (q) => { const t = performance.now(), r = await plain.words(dana, q, 10); wordMs.push(performance.now() - t); return r; }],
      ['meaning', (q) => plain.meaning(dana, q, 10)], ['both', (q) => plain.both(dana, q, 10)],
      ['both, meaning twice', async (q) => { const m = await plain.meaning(dana, q, 20); return fuse([m, m, await plain.words(dana, q, 20)], 10); }], // tried after the first run, so don't trust it on these questions
      ['meaning, then reranked', async (q) => { const m = await plain.meaning(dana, q, 10); return timed.rerank(q, m).catch(() => m); }],
      ['both, then reranked', (q) => again.search(dana, q, 10)],
    ];
    const groups = [...new Set(CASES.map((x) => x.group))], missed = new Map<string, string[]>();
    console.log(`${'first three (first place)'.padEnd(27)}${groups.map((g) => `${g} (${CASES.filter((x) => x.group === g).length})`.padEnd(24)).join('')}all (${CASES.length})`);
    for (const [name, search] of steps) {
      const at = new Map<Case, number>(); for (const x of CASES) at.set(x, (await search(x.q)).findIndex(right(x)));
      const score = (list: Case[]) => `${list.filter((x) => at.get(x)! >= 0 && at.get(x)! < 3).length} (${list.filter((x) => at.get(x) === 0).length})`;
      console.log(`${name.padEnd(27)}${groups.map((g) => score(CASES.filter((x) => x.group === g)).padEnd(24)).join('')}${score(CASES)}`);
      missed.set(name, CASES.filter((x) => at.get(x)! < 0 || at.get(x)! > 2).map((x) => `${x.q}  (${at.get(x)! < 0 ? 'not in ten' : `place ${at.get(x)! + 1}`})`));
    }
    for (const n of ['meaning', 'both', 'meaning, then reranked', 'both, then reranked']) { console.log(`\nmissed by: ${n}`); for (const m of missed.get(n)!) console.log(`  ${m}`); }
    const mid = (a: number[]) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)]!, sum = (k: keyof Usage) => used.reduce((n, u) => n + (u[k] ?? 0), 0);
    console.log(`\nword search       median ${mid(wordMs).toFixed(0)} ms`);
    console.log(`reranking         median ${Math.round(mid(ms))} ms, slowest ${Math.round(Math.max(...ms))} ms, ${used.length} calls, in ${sum('inputTokens')} out ${sum('outputTokens')} tokens, ${costUsd(c.OPENAI_MODEL, { inputTokens: sum('inputTokens'), outputTokens: sum('outputTokens') }).toFixed(4)} USD, problems: ${problems.join('; ') || 'none'}`);
  },
  /** The same questions about codes, before and after 400 more codes come into the database. Their texts are made up from a few sentences. They are deleted at the end. */
  async many() {
    const i = index(), qs = CASES.filter((c) => /\d{4}/.test(c.q)), places = async (title: string) => {
      console.log(`\n${title}`); for (const c of qs) { const at = async (hits: Promise<Hit[]>) => { const n = (await hits).findIndex(right(c)); return (n < 0 ? 'not in 100' : `place ${n + 1}`).padEnd(12); }; console.log(`  words ${await at(i.words(dana, c.q, 100))} meaning ${await at(i.meaning(dana, c.q, 100))} both ${await at(i.both(dana, c.q, 100))} ${c.q.slice(0, 60)}`); }
    };
    const what = ['The file', 'The picture', 'The payment', 'The invitation', 'The export', 'The project', 'The session', 'The task'], why = ['has a wrong format', 'is too big', 'was refused', 'has expired', 'is used by somebody else'], then = ['Try it again.', 'Ask an owner.', 'Check it, and send it again.'];
    const codes = Array.from({ length: 400 }, (_, k) => 4200 + k), text = `# Error codes of the connectors\n${codes.map((n, k) => `## E${n}\n${what[k % 8]} ${why[k % 5]}. ${then[k % 3]}`).join('\n')}`;
    await places('72 passages'); const store = new PgIndex(pool, embedder());
    try { console.log(`\n${(await store.save('many-codes.md', toChunks('many-codes.md', text), PUBLIC)).tokens} tokens for 400 more codes`); await places('472 passages');
      // Is it the index that misses something, or is the passage really so far away? Count exactly, without any index.
      const { vectors: [v] } = await embedder().embed(['E4017']), exact = (await pool.query<{ n: number }>(`select count(*)::int n from passages where embedding <=> $1::vector < (select embedding <=> $1::vector from passages where id = 'error-codes.md#e4017')`, [`[${v!.join(',')}]`])).rows[0]!.n;
      console.log(`\ncounted exactly: ${exact} passages are closer to "E4017" than the right one. The search for 100 returned ${(await i.meaning(dana, 'E4017', 100)).length}`); } finally { await store.remove('many-codes.md'); }
  },
  async filter() {
    const q = 'My refund is late. Can you make an exception?', customers = { audience: 'customers' };
    const missing = (await pool.query(`select count(*)::int n from passages where not meta ? 'audience'`)).rows[0].n; console.log(q);
    console.log('  no filter'); const all = await index().both(dana, q, 3); show(all, 4);
    console.log('  filter afterwards'); show(all.filter((h) => !h.passage.file.startsWith('staff-')), 4);
    console.log(`  filter in the query, but ${missing} passages have no audience`); show(await index({ where: customers }).both(dana, q, 3), 4);
    // Old pages without a value get one. A decision by a person, not a guess in the query.
    await pool.query(`update passages set meta = meta || '{"audience":"customers"}' where not meta ? 'audience'`);
    console.log('  filter in the query, every passage has a value'); show(await index({ where: customers }).both(dana, q, 3), 4);
    await pool.query(`update passages set meta = meta - 'audience' where file not in ('error-codes.md', 'release-notes.md', 'staff-refunds.md', 'security-handbook.md')`);
  },
  /** The complete path, with the search of lesson 15 and with the new one. */
  async ask() {
    const c = loadConfig(), p = new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal());
    for (const q of ['E4017', "I can't log in any more."]) for (const [name, search] of [['meaning only', { search: (x: string, n: number) => index().meaning(dana, x, n) }], ['both, reranked', index({ reranker: new ModelReranker(p) }).for(dana)]] as const) {
      const t = performance.now(), r = await askKnowledge(p, search, q);
      console.log(`${q}   [${name}]\n  found    ${r.hits.map((h) => h.passage.id).join(', ')}\n  outcome  ${r.outcome}  ${Math.round(performance.now() - t)} ms\n  answer   ${r.text}`);
    }
  },
  async down() {
    const i = new HybridIndex(pool, NONE, { onProblem: (p) => console.log(`  log: ${p}`) });
    for (const q of ['E4017', 'How can my coworker join us?']) { console.log(q); show(await i.both(dana, q, 3), 4); }
  },
};
const run = runs[process.argv[2] ?? ''];
try { if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run(); } finally { await pool.end(); }
