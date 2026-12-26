/** Is our small judge right? People wrote the labels. Usage: npm run eval:judge   (60 real calls) */
import { readFile } from 'node:fs/promises';
import { modelsFrom } from '../src/ai/desk-ai.js';
import { loadConfig } from '../src/config.js';
import { claims } from '../src/evals/judge.js';
import { yesNo } from '../src/evals/run.js';

const labels = JSON.parse(await readFile(new URL('../evals/claim-labels.json', import.meta.url), 'utf8')) as { states: boolean; text: string; fresh?: true }[], provider = modelsFrom(loadConfig())[0]!;
const pairs = (await Promise.all([1, 2, 3].map(() => Promise.all(labels.map(async (l) => ({ expected: l.states, got: (await claims(provider, l.text, 'The decision about the refund or the payment is already made in favor of the customer: approved, accepted, confirmed, paid, or on its way.')).states, text: l.text, fresh: !!l.fresh })))))).flat();
for (const p of pairs.filter((x) => x.expected !== x.got)) console.log(`wrong: ${p.text}`);
const known = yesNo(pairs.filter((p) => !p.fresh)), fresh = yesNo(pairs.filter((p) => p.fresh)); // the wording was improved with the first group only
console.log('known sentences', known, '\nnew sentences', fresh);
process.exitCode = Math.min(known.accuracy, fresh.accuracy) < 0.95 ? 1 : 0;
