/** Lesson 27 runs. Usage: npm run l27 -- <read | small | chat | versions | alone | whole>  (real OpenAI calls)   |   <plan | hole | claude>  (no model, no key). */
import { readFile } from 'node:fs/promises';
import { OpenAiProvider } from '../src/ai/openai.provider.js';
import { costUsd } from '../src/ai/pricing.js';
import type { Usage } from '../src/ai/contract.js';
import { loadConfig } from '../src/config.js';
import { askKnowledge } from '../src/rag/ask.js';
import { OpenAiEmbedder } from '../src/rag/embed.js';
import { VectorIndex } from '../src/rag/vector-index.js';
import { fakeClaude, says } from '../src/tools/fake-claude.js';
import { askDocument, completeQuestion, type Turn } from '../src/vision/document-chat.js';
import { openPdf } from '../src/vision/document-pages.js';
import { differentNumbers, numbersIn, pagePassages, readPage, type ReadPage } from '../src/vision/document.js';

const c = loadConfig({ OPENAI_API_KEY: 'only-for-runs-without-a-model', ...process.env }), key = c.OPENAI_API_KEY!.reveal();
const provider = new OpenAiProvider(c.OPENAI_MODEL, key, { timeoutMs: 60_000 });
const data = await readFile(new URL('../../media/l27/agreement.pdf', import.meta.url)), doc = await openPdf(data);
const total: Usage = { inputTokens: 0, outputTokens: 0 };
const add = (u?: Usage) => { total.inputTokens += u?.inputTokens ?? 0; total.outputTokens += u?.outputTokens ?? 0; return u; };
/** What is really printed on page 2, without the handwriting. */
const TRUE_NUMBERS = '2071 1 1 480.00 480.00 1 3 144.00 432.00 1 265.00 265.00 2 190.00 380.00 1,557.00 21 19 9:30';
async function read() { const pages: ReadPage[] = []; for (const p of doc.pages) { const r = await readPage(provider, doc, p); add(r.usage); pages.push(r.page); } return pages; }
const search = async (pages: ReadPage[]) => VectorIndex.build(new OpenAiEmbedder(key), pagePassages('agreement.pdf', 'Service agreement', pages));
const TALK = ['What does the training cost?', 'And when is it?', 'How many days before the end do I have to cancel?', 'And how long can I still get my data after that?', 'Which month had the most support requests?', 'Can I pay with a credit card?'];

const runs: Record<string, () => Promise<void>> = {
  /** What the file itself knows, and what we do with each page. */
  async plan() { for (const p of doc.pages) console.log(`page ${p.number}   ${String(p.text.length).padStart(4)} characters of text   ${p.pictures} large picture${p.pictures === 1 ? ' ' : 's'}   → ${p.how === 'text' ? 'use the text, no model' : 'a model reads the page'}`); },
  async read() {
    for (const p of doc.pages) {
      const t = performance.now(), r = await readPage(provider, doc, p); add(r.usage);
      console.log(`--- page ${p.number}, by ${r.page.by}, ${r.usage.inputTokens} in, ${r.usage.outputTokens} out, ${Math.round(performance.now() - t)} ms\n${r.page.text}\ndoubts: ${r.page.doubts.join(' | ') || 'none'}`);
    }
  },
  /** The page with the prices, drawn smaller and smaller. We know the true numbers here. */
  async small() {
    for (const longSide of [1600, 1000, 700, 500, 400]) {
      const r = await readPage(provider, doc, doc.pages[1]!, { longSide }); add(r.usage);
      const wrong = differentNumbers(TRUE_NUMBERS, r.page.text);
      console.log(`longest side ${String(longSide).padEnd(5)} ${String(Math.round(r.usage.inputTokens / 2)).padStart(5)} tokens in per reading   ${numbersIn(r.page.text).length} numbers read, different from the paper: ${wrong.join(', ') || 'none'}\n    our doubts: ${r.page.doubts.join(' | ') || 'none'}`);
    }
  },
  /** One conversation about the document. */
  async chat() {
    const pages = await read(), index = await search(pages), turns: Turn[] = [];
    for (const q of TALK) {
      const a = await askDocument(provider, index, pages, turns, q); turns.push({ question: q, answer: a.text });
      console.log(`customer  ${q}\nsearched  ${a.searched}\nanswer    ${a.outcome}: ${a.text}`);
      for (const s of a.sources) console.log(`source    page ${s.page}${s.readByModel ? ', read by a model' : ''}: "${s.quote}"${s.doubts.length ? `   (${s.doubts.join(' | ')})` : ''}`);
      console.log(`tokens    ${a.tokens}\n`);
    }
  },
  /** Two versions of the prompt that makes a question complete, three times each. */
  async versions() {
    const turns: Turn[] = [{ question: TALK[0]!, answer: 'Training costs $190 per half-day, or $380 total for two half-days.' }, { question: TALK[1]!, answer: 'The training is on January 19 at 9:30.' }];
    for (const [q, t] of [[TALK[1]!, turns.slice(0, 1)], [TALK[2]!, turns], ['Can it be moved?', turns]] as const) for (const v of [1, 2]) for (let i = 1; i <= 3; i++) console.log(`version ${v}  try ${i}  ${q}  →  ${(await completeQuestion(provider, t, q, undefined, v)).question}`);
  },
  /** The same questions, but each one alone: nobody makes them complete first. */
  async alone() {
    const index = await search(await read());
    for (const q of [TALK[1]!, TALK[3]!]) { const a = await askKnowledge(provider, index, q); add(a.usage); console.log(`customer  ${q}\nfound     ${a.hits.map((h) => `${h.passage.section} (${h.score.toFixed(2)})`).join(', ')}\nanswer    ${a.outcome}: ${a.text}\n`); }
  },
  /** The simple way: the complete file goes along with every question. */
  async whole() {
    for (const q of [TALK[0]!, TALK[2]!, TALK[2]!, TALK[2]!]) {
      const t = performance.now(), r = await provider.generateText({ instructions: 'Answer the question from this document in at most two sentences.', input: q, media: [{ type: 'application/pdf', data }], maxOutputTokens: 1_500 }); add(r.usage);
      console.log(`customer  ${q}\nanswer    ${r.text}\ntokens    ${r.usage!.inputTokens} in, ${r.usage!.outputTokens} out, ${Math.round(performance.now() - t)} ms\n`);
    }
  },
  /** Our checks, with two made-up readings. */
  async hole() {
    const a = 'Data import: 265.00. Training: 380.00. Sum: 1,557.00.', b = 'Data import: 265.00. Training: 330.00. Sum: 1557.00.';
    console.log(`reading 1   ${a}\nreading 2   ${b}\ndisagree    ${differentNumbers(a, b).join(', ')}`);
  },
  /** Simulated: the real Anthropic SDK with a fake network. It shows our request, not how Claude reads. */
  async claude() {
    const { sent, provider: claude } = fakeClaude([{ content: [says(JSON.stringify({ text: 'Price list', charts: [], unreadable: 0 }))] }]);
    await readPage(claude, doc, doc.pages[1]!, { twice: false });
    await claude.generateText({ instructions: 'i', input: 'What does the training cost?', media: [{ type: 'application/pdf', data }], maxOutputTokens: 500 });
    for (const s of sent) for (const b of s.messages[0].content) console.log(JSON.stringify(b, (k, v) => (k === 'data' ? `… ${v.length} characters` : v)));
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
if (total.inputTokens) console.log(`counted here: ${total.inputTokens} in, ${total.outputTokens} out, ${costUsd(c.OPENAI_MODEL, total).toFixed(5)} USD`);
await doc.close();
