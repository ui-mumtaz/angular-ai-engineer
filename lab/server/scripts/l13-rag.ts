/** Lesson 13 runs. Usage: npm run l13 -- <without | ask | outside | tokens | change | meaning>  (real OpenAI calls)   |   <passages | search | recall | fake>  (no model, no key). */
import OpenAI from 'openai';
import type { AiProvider } from '../src/ai/contract.js';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { loadConfig } from '../src/config.js';
import { askKnowledge, type KnowledgeAnswer } from '../src/rag/ask.js';
import { ingest, toPassages } from '../src/rag/ingest.js';
import { WordIndex } from '../src/rag/retriever.js';
import { renderPrompt } from '../src/prompts/registry.js';
import { QUESTIONS } from './l13-questions.js';

const passages = await ingest(), index = new WordIndex(passages);
const live = () => { const c = loadConfig(); return { p: new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal()), client: new OpenAI({ apiKey: c.OPENAI_API_KEY!.reveal() }), model: c.OPENAI_MODEL }; };
function show(q: string, r: KnowledgeAnswer) {
  console.log(`question  ${q}\nfound     ${r.hits.map((h) => `${h.passage.id} (${h.score.toFixed(1)})`).join(', ') || 'nothing'}\noutcome   ${r.outcome}\nanswer    ${r.text}`);
  for (const c of r.citations) console.log(`source    ${c.title}: ${c.section}  "${c.quote}"`);
  console.log(`tokens    ${r.usage ? `${r.usage.inputTokens} in, ${r.usage.outputTokens} out` : 'no model call'}\n`);
}
const Q = 'How long can I get a refund for a yearly plan?';

const runs: Record<string, () => Promise<void>> = {
  async passages() { console.log(`${new Set(passages.map((p) => p.file)).size} documents, ${passages.length} passages`); for (const p of passages.slice(0, 4)) console.log(`${p.id.padEnd(34)} ${p.text.slice(0, 60)}…`); },
  async search() { for (const q of [Q, 'Can I get my money back?', 'Is anybody there on Sunday?']) { console.log(q); for (const h of await index.search(q, 3)) console.log(`  ${h.score.toFixed(1).padStart(5)}  ${h.passage.id}`); } },
  /** Is the right passage among the first three? The model has no part in this. */
  async recall() {
    for (const kind of ['ours', 'theirs'] as const) {
      let first = 0, top3 = 0; const missed: string[] = [];
      for (const q of QUESTIONS) { const at = (await index.search(q[kind], 3)).findIndex((h) => h.passage.id === q.id); if (at === 0) first++; if (at >= 0) top3++; else missed.push(q[kind]); }
      console.log(`${kind.padEnd(7)} first ${first}/${QUESTIONS.length}   in the first three ${top3}/${QUESTIONS.length}`);
      for (const m of missed) console.log(`        missed: ${m}`);
    }
  },
  /** The same model without our documents. */
  async without() { const r = await live().p.generateText({ instructions: 'You are a support assistant for a SaaS product. Answer in at most 3 sentences.', input: Q, maxOutputTokens: 1500 }); console.log(`question  ${Q}\nanswer    ${r.text}`); },
  async ask() { const { p } = live(); for (const q of [Q, 'Who can turn off two-step sign-in if I lost my phone?']) show(q, await askKnowledge(p, index, q)); },
  async outside() { const { p } = live(); for (const q of ['Does the Team plan have a phone hotline?', 'Which refund limit does your competitor have?', 'Bonjour!']) show(q, await askKnowledge(p, index, q)); },
  /** What the search saves: every document in every question, or only three passages. Counted by the API, no answer generated. */
  async tokens() {
    const { client, model } = live(), some = (await index.search(Q, 3)).map((h) => h.passage);
    for (const [name, list] of [['all passages', passages], ['three passages', some]] as const) {
      const r = renderPrompt('knowledge-answer', 1, { question: Q, sources: list.map((x) => ({ title: `${x.title}: ${x.section}`, text: x.text })) });
      console.log(`${name.padEnd(15)} ${(await client.responses.inputTokens.count({ model, instructions: r.instructions, input: r.input })).input_tokens} input tokens`);
    }
  },
  /** One sentence in the document changes, and so does the answer. No training, no deployment. */
  async change() {
    const { p } = live(); show(Q, await askKnowledge(p, index, Q));
    const edited = passages.map((x) => (x.id === 'refunds.md#time-limit' ? { ...x, text: x.text.replace('30 days', '45 days') } : x));
    console.log('--- the document now says 45 days\n'); show(Q, await askKnowledge(p, new WordIndex(edited), Q));
  },
  /** The answer is in our documents, but the customer uses other words. */
  async meaning() { const { p } = live(); for (const q of ['Can I still get my money back after three weeks?', 'How can my coworker join us?', 'Is anybody there on Sunday?']) show(q, await askKnowledge(p, index, q)); },
  /** Simulated model: a nice answer with an invented quote. */
  async fake() {
    const liar = (quote: string) => ({ async generateStructured() { return { data: { found: true, answer: 'You have 90 days.', citations: [{ source: 1, quote }] } }; } }) as unknown as AiProvider;
    for (const quote of ['For yearly plans, the limit is 90 days.', 'For yearly plans, the limit is 30 days.']) { const r = await askKnowledge(liar(quote), index, Q); console.log(`quote "${quote}"\n  → ${r.outcome}: ${r.text}`); }
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
