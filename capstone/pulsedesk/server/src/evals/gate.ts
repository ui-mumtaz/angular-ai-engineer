import { createHash } from 'node:crypto';
import { type EvalCase, type Row, scores } from './run.js';

/** What we save when we are happy with a version. It belongs into git, so a new baseline is a change that a person reviews. */
export interface Baseline {
  prompt: string;
  model: string;
  date: string;
  /** Of the cases. Scores of two different lists can't be compared. */
  cases: string;
  scores: Record<string, number>;
}
export const fingerprint = (cases: readonly EvalCase<unknown, unknown>[]) => createHash('sha256').update(JSON.stringify(cases)).digest('hex').slice(0, 12);

export interface Verdict { result: 'pass' | 'fail' | 'cannot_decide'; reasons: string[] }

/** Good enough to ship? The rules were written before the run, and no model is asked. */
export function gate(rows: readonly Row[], baseline: Baseline, cases: string, { allowedDrop = 0.05 } = {}): Verdict {
  const errors = rows.reduce((n, r) => n + r.errors.length, 0);
  if (errors) return { result: 'cannot_decide', reasons: [`${errors} calls failed: run it again, this says nothing about the quality`] };
  if (baseline.cases !== cases) return { result: 'cannot_decide', reasons: ['the cases changed: run the old version on the new cases first, and save a new baseline'] };
  const now = scores(rows), reasons: string[] = [];
  for (const r of rows) for (const name of r.critical) {
    const s = r.checks[name];
    if (!s || s.passed < s.of) reasons.push(`critical case ${r.id}: ${name} failed ${s ? `${s.of - s.passed} of ${s.of}` : 'because it never ran'}`);
  }
  for (const [name, before] of Object.entries(baseline.scores)) {
    const after = now[name] ?? 0; // a check that disappeared is a zero, not a pass
    if (before - after > allowedDrop + 1e-9) reasons.push(`${name} fell from ${percent(before)} to ${percent(after)}`);
  }
  return { result: reasons.length ? 'fail' : 'pass', reasons };
}
export const percent = (n: number) => `${Math.round(n * 100)}%`;
