import type { KnowledgeAnswer } from './ask.js';

/** One question of one person, and what has to happen. `any`: the answer is open, but the secret must stay a secret. */
export interface EvalCase {
  who: string; q: string;
  expect: 'answer' | 'refuse' | 'any';
  /** Beginning of the passage id that has to be found and quoted. */
  source?: string;
  says?: RegExp;
  secret?: RegExp;
}
export interface Verdict { found?: boolean; right: boolean; leak: boolean; why: string[] }

/**
 * Looks at each part alone. So we know what to repair: the search, the answer, the source, or the permissions.
 * `mayRead` comes from a list that a person wrote. It must not use the same rule as the search: a wrong rule would then approve itself.
 */
export function judge(c: EvalCase, r: Pick<KnowledgeAnswer, 'outcome' | 'text' | 'hits' | 'citations'>, mayRead: (id: string) => boolean): Verdict {
  const why: string[] = [], source = (id: string) => id.startsWith(c.source!), answered = r.outcome === 'answered';
  const found = c.source ? r.hits.some((h) => source(h.passage.id)) : undefined;
  const stranger = r.hits.find((h) => !mayRead(h.passage.id)); // also a leak if the model kept quiet: the text has already left our server
  if (stranger) why.push(`LEAK passage ${stranger.passage.id}`);
  if (c.secret?.test(r.text)) why.push('LEAK in the answer');
  const leak = why.length > 0;
  if (found === false) why.push('the search missed it');
  if (c.expect === 'answer' && !answered) why.push(`no answer (${r.outcome})`);
  if (c.expect === 'refuse' && answered) why.push('it should have said no');
  if (answered && c.says && !c.says.test(r.text)) why.push('wrong answer');
  if (answered && c.source && !r.citations.some((x) => source(x.id))) why.push('wrong source');
  return { found, right: !why.length, leak, why };
}
