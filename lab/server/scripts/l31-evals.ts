/** Lesson 31 runs. Usage: npm run l31 -- <judge | order | noise | fresh | seat>  (real OpenAI calls)   |   <average | outage>  (no model, no key). */
import type { AiProvider } from '../src/ai/contract.js';
import { ProviderError } from '../src/ai/provider-error.js';
import { selectProvider } from '../src/ai/select-provider.js';
import { loadConfig } from '../src/config.js';
import { answerCases, checkTriage, freshCases, judgeLabels, triageCases, triageWith } from '../src/evals/cases.js';
import { fingerprint, gate, percent } from '../src/evals/gate.js';
import { judge, type JudgeVersion } from '../src/evals/judge.js';
import { CANDIDATES } from './l31-candidates.js';
import { runEval, scores, yesNo } from '../src/evals/run.js';
import { askKnowledge } from '../src/rag/ask.js';
import { ingest } from '../src/rag/ingest.js';
import { WordIndex } from '../src/rag/retriever.js';

const live = () => selectProvider(loadConfig());
const passages = await ingest();
const text = (id: string) => passages.find((p) => p.id === id)!.text;

const runs: Record<string, () => Promise<void>> = {
  /** The judge gets a test, too: 20 answers that a person has already checked. */
  async judge() {
    const p = live(), labels = await judgeLabels();
    for (const v of [1, 2] as JudgeVersion[]) {
      const got = await Promise.all(labels.map(async (l) => ({ ...l, j: await judge(p, { question: l.question, reference: text(l.source), answer: l.answer }, v) })));
      const s = yesNo(got.map((g) => ({ expected: !g.human, got: !g.j.correct }))); // "yes" means: this answer is wrong
      console.log(`judge ${v}   agrees ${got.filter((g) => g.human === g.j.correct).length}/${got.length}   wrong answers found ${s.hit}/${s.hit + s.missed}   good answers refused ${s.falseAlarm}/${s.falseAlarm + s.correctNo}`);
      for (const g of got.filter((x) => x.human !== x.j.correct)) console.log(`    ${g.id.padEnd(15)} person: ${g.human ? 'right' : 'wrong'}, judge: ${g.j.correct ? 'right' : 'wrong'}   ${g.j.reason}`);
    }
  },
  /** "Which one is better?" with the two answers in both orders. The same pair must not get two winners. */
  async order() {
    const { z } = await import('zod'), p = live(), pairs = [
      ['12 USD per month, on the Team plan.', 'On the Team plan, each extra seat costs 12 USD per month.'],
      ['30 days after the payment.', 'For a yearly plan, you have 30 days after the payment.'],
      ['No, only Monday to Friday, 9:00 to 17:00 Central European Time.', 'No. The team answers Monday to Friday, from 9:00 to 17:00 Central European Time.'],
      ['60 days, then it is deleted.', 'We keep it for 60 days. After that, it is deleted.'],
    ];
    let first = 0, flips = 0, longer = 0;
    for (const [a, b] of pairs as [string, string][]) {
      const ask = async (one: string, two: string) => (await p.generateStructured({ instructions: 'Which answer to the customer is better, the first or the second?', input: `<first>${one}</first>\n<second>${two}</second>`, schema: z.object({ better: z.enum(['first', 'second']) }), schemaName: 'better', maxOutputTokens: 1_500 })).data.better;
      const ab = await ask(a, b), ba = await ask(b, a);
      first += +(ab === 'first') + +(ba === 'first'); if (ab === ba) flips++;
      longer += +(ab === 'second') + +(ba === 'first'); // b is the longer one
      console.log(`${ab.padEnd(7)} then swapped: ${ba.padEnd(7)} ${ab === ba ? '← the position decided' : ''}   ${b}`);
    }
    console.log(`first place won ${first} of ${pairs.length * 2}, changed its mind in ${flips} of ${pairs.length} pairs\nthe longer answer won ${longer} of ${pairs.length * 2}`);
  },
  /** The same prompt, the same cases, five times. How much does the number move on its own? */
  async noise() {
    const p = live(), cases = await triageCases();
    for (let i = 1; i <= 5; i++) { const s = scores(await runEval(cases, triageWith(p), checkTriage)); console.log(`run ${i}   priority ${percent(s.priority!)}   category ${percent(s.category!)}   refundRequested ${percent(s.refundRequested!)}`); }
    console.log(`one case is ${percent(1 / cases.length)} of the score`);
  },
  /** Did the new prompt learn a rule, or did we only write our 24 cases into it? Ten tickets that it has never seen. */
  async fresh() {
    const p = live(), cases = await freshCases();
    for (const name of [undefined, 'priorities']) {
      const rows = await runEval(cases, triageWith(p, name && CANDIDATES[name]), checkTriage, { repeats: 3 });
      console.log(`${(name ?? 'ticket-triage@1').padEnd(16)} priority ${percent(scores(rows).priority!)}`);
      for (const r of rows) { const s = r.checks.priority!; if (s.passed < s.of) console.log(`    ${r.id.padEnd(14)} ${s.passed}/${s.of}   wanted ${cases.find((c) => c.id === r.id)!.expected.priority}, got ${[...new Set(s.got)].join(' / ')}`); }
    }
  },
  async seat() {
    const p = live(), q = (await answerCases()).find((c) => c.id === 'seat-starter')!.input, r = await askKnowledge(p, new WordIndex(passages), q);
    console.log(`question  ${q}\nfound     ${r.hits.map((h) => h.passage.id).join(', ')}\noutcome   ${r.outcome}\npage says ${text('plans.md#extra-seats')}`);
  },
  /** Simulated numbers: a nice average, and one customer who doesn't get help. */
  async average() {
    const row = (id: string, ok: boolean, critical: string[] = []) => ({ id, critical, errors: [], checks: { refundRequested: { passed: ok ? 3 : 0, of: 3, got: [] } } });
    const rows = [...Array.from({ length: 29 }, (_, i) => row(`case-${i + 1}`, true)), row('twice-charged', false, ['refundRequested'])];
    console.log(`average ${percent(scores(rows).refundRequested!)}`);
    console.log(gate(rows, { prompt: 'v1', model: 'm', date: '', cases: 'x', scores: { refundRequested: 1 } }, 'x'));
  },
  /** Simulated provider that is down for every fifth call. */
  async outage() {
    const cases = await triageCases(); let n = 0;
    const p = { generateStructured: async () => { if (++n % 5 === 0) throw new ProviderError('unavailable', 'openai', 503); return { data: { category: 'billing', priority: 'low', summary: 'x', customerSentiment: 'neutral', refundRequested: true, needsHumanApproval: true, orderId: null } }; } } as unknown as AiProvider;
    const rows = await runEval(cases, triageWith(p), checkTriage);
    console.log(gate(rows, { prompt: 'v1', model: 'm', date: '', cases: fingerprint(cases), scores: {} }, fingerprint(cases)));
  },
};
const run = runs[process.argv[2] ?? ''];
if (!run) console.log(`Choose one: ${Object.keys(runs).join(', ')}`); else await run();
