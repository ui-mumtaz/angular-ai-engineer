/** The check before a change goes live. Usage: npm run eval -- [candidate] [--save]   (real OpenAI calls, less than one cent)
 *  Exit code: 0 = ship it, 1 = it got worse, 2 = can't decide. `--save` writes a new baseline: commit it, so that a person reviews it. */
import { readFile, writeFile } from 'node:fs/promises';
import type { Usage } from '../src/ai/contract.js';
import { costUsd } from '../src/ai/pricing.js';
import { selectProvider } from '../src/ai/select-provider.js';
import { loadConfig } from '../src/config.js';
import { answerCases, checkAnswer, checkTriage, triageCases, triageWith } from '../src/evals/cases.js';
import { type Baseline, fingerprint, gate, percent } from '../src/evals/gate.js';
import { runEval, scores } from '../src/evals/run.js';
import { prompts } from '../src/prompts/registry.js';
import { askKnowledge } from '../src/rag/ask.js';
import { ingest } from '../src/rag/ingest.js';
import { WordIndex } from '../src/rag/retriever.js';
import { CANDIDATES } from './l31-candidates.js';

const args = process.argv.slice(2), name = args.find((a) => !a.startsWith('--')), save = args.includes('--save'), REPEATS = 3;
if (name && !Object.hasOwn(CANDIDATES, name)) { console.error(`Candidates: ${Object.keys(CANDIDATES).join(', ')}`); process.exit(2); }
const provider = selectProvider(loadConfig()), total: Usage = { inputTokens: 0, outputTokens: 0 };
let calls = 0;
const add = (u?: Usage) => { calls++; total.inputTokens += u?.inputTokens ?? 0; total.outputTokens += u?.outputTokens ?? 0; };

const triage = await triageCases(), answers = await answerCases(), passages = await ingest(), index = new WordIndex(passages);
const started = performance.now();
const rows = [
  ...(await runEval(triage, triageWith(provider, name ? CANDIDATES[name] : undefined, add), checkTriage, { repeats: REPEATS })),
  ...(await runEval(answers, async (q) => { const r = await askKnowledge(provider, index, q); add(r.usage); return r; }, checkAnswer(provider, passages, add), { repeats: REPEATS })),
];
const cases = fingerprint([...triage, ...answers]), path = new URL('../evals/baseline.json', import.meta.url), now = scores(rows);
const saved = await readFile(path, 'utf8').then((t) => JSON.parse(t) as Baseline, () => undefined);

console.log(`prompt    ${name ?? 'ticket-triage@1'}   model ${provider.model}   ${rows.length} cases × ${REPEATS}`);
for (const [k, v] of Object.entries(now)) console.log(`${k.padEnd(16)} ${percent(v).padStart(4)}${saved ? `   baseline ${percent(saved.scores[k] ?? 0)}` : ''}`);
for (const r of rows) for (const [k, s] of Object.entries(r.checks)) if (s.passed < s.of) console.log(`  ${r.critical.includes(k) ? '!' : ' '} ${r.id.padEnd(18)} ${k.padEnd(16)} ${s.passed}/${s.of}   got ${[...new Set(s.got)].join(' / ')}`);
for (const r of rows.filter((x) => x.errors.length)) console.log(`  ? ${r.id.padEnd(18)} ${r.errors.join('; ')}`);
console.log(`calls     ${calls} model answers, ${total.inputTokens} tokens in, ${total.outputTokens} out, ${costUsd(provider.model, total).toFixed(4)} USD, ${Math.round((performance.now() - started) / 1000)} s`);

if (save) {
  if (rows.some((r) => r.errors.length)) { console.error('Not saved: some calls failed'); process.exit(2); }
  const b: Baseline = { prompt: name ?? prompts['ticket-triage'].map((p) => `ticket-triage@${p.version}`)[0]!, model: provider.model, date: new Date().toISOString().slice(0, 10), cases, scores: now };
  await writeFile(path, `${JSON.stringify(b, null, 2)}\n`); console.log('saved     evals/baseline.json');
} else if (!saved) { console.error('No baseline yet: run with --save'); process.exitCode = 2; }
else {
  const v = gate(rows, saved, cases);
  console.log(`result    ${v.result.toUpperCase()}`); for (const r of v.reasons) console.log(`  - ${r}`);
  process.exitCode = { pass: 0, fail: 1, cannot_decide: 2 }[v.result];
}
