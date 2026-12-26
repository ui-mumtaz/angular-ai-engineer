/** One example with the answer that we want. A person wrote the expected part before the first run. */
export interface EvalCase<I, E> {
  id: string;
  input: I;
  expected: E;
  /** Names of checks that must pass every time. An average must never hide them. */
  critical?: string[];
}
export interface Check { name: string; pass: boolean; got?: string }
export interface Row {
  id: string;
  critical: string[];
  checks: Record<string, { passed: number; of: number; got: string[] }>;
  /** The provider was down or too slow. That says nothing about the quality, so it's counted on its own. */
  errors: string[];
}

/** Runs every case `repeats` times, a few at the same time. The checks are plain functions: they get the output and the expected part. */
export async function runEval<I, E, O>(
  cases: readonly EvalCase<I, E>[], system: (input: I) => Promise<O>, check: (out: O, expected: E, input: I) => Check[] | Promise<Check[]>,
  { repeats = 1, parallel = 4 } = {},
): Promise<Row[]> {
  if (new Set(cases.map((c) => c.id)).size !== cases.length) throw new Error('Two cases have the same id');
  const rows = cases.map((c): Row => ({ id: c.id, critical: c.critical ?? [], checks: {}, errors: [] }));
  const jobs = cases.flatMap((c, i) => Array.from({ length: repeats }, () => async () => {
    const row = rows[i]!;
    try {
      for (const { name, pass, got } of await check(await system(c.input), c.expected, c.input)) {
        const s = (row.checks[name] ??= { passed: 0, of: 0, got: [] });
        s.of++; if (pass) s.passed++; else if (got !== undefined) s.got.push(got);
      }
    } catch (err) { row.errors.push(err instanceof Error ? err.message : String(err)); }
  }));
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(parallel, jobs.length) }, async () => { while (next < jobs.length) await jobs[next++]!(); }));
  return rows;
}

/** One number for each check: how many of all tries passed. */
export function scores(rows: readonly Row[]): Record<string, number> {
  const sum: Record<string, { passed: number; of: number }> = {};
  for (const r of rows) for (const [name, s] of Object.entries(r.checks)) { const t = (sum[name] ??= { passed: 0, of: 0 }); t.passed += s.passed; t.of += s.of; }
  return Object.fromEntries(Object.entries(sum).map(([name, s]) => [name, s.passed / s.of]));
}

/** For a yes-or-no question, one percentage isn't enough: there are two ways to be wrong. */
export function yesNo(pairs: readonly { expected: boolean; got: boolean }[]) {
  const n = (expected: boolean, got: boolean) => pairs.filter((p) => p.expected === expected && p.got === got).length;
  const hit = n(true, true), missed = n(true, false), falseAlarm = n(false, true), correctNo = n(false, false);
  return { hit, missed, falseAlarm, correctNo, precision: hit / (hit + falseAlarm), recall: hit / (hit + missed), accuracy: (hit + correctNo) / pairs.length };
}
