import { followUp } from './follow-up.js';
import { knowledgeAnswer } from './knowledge-answer.js';
import { passageRerank } from './passage-rerank.js';
import { pageReading } from './page-reading.js';
import { screenReading } from './screen-reading.js';
import { supportAnswer } from './support-answer.js';
import { ticketTriage } from './ticket-triage.js';

export interface PromptVersion<V> {
  version: number;
  /** What changed, and why. The first thing you read when answers get worse. */
  note: string;
  instructions: string;
  input: (vars: V) => string;
}

export interface RenderedPrompt {
  /** For logs and evaluations, for example "support-answer@3". */
  ref: string;
  instructions: string;
  input: string;
}

/** Every version stays here. A published version is never edited: add the next one instead. */
export const prompts = { 'support-answer': supportAnswer, 'ticket-triage': ticketTriage, 'knowledge-answer': knowledgeAnswer, 'passage-rerank': passageRerank, 'screen-reading': screenReading, 'page-reading': pageReading, 'follow-up': followUp };
export type PromptId = keyof typeof prompts;
type VarsOf<I extends PromptId> = Parameters<(typeof prompts)[I][number]['input']>[0];

export function renderPrompt<I extends PromptId>(id: I, version: number, vars: VarsOf<I>): RenderedPrompt {
  const p = (prompts[id] as PromptVersion<VarsOf<I>>[]).find((x) => x.version === version);
  if (!p) throw new RangeError(`Unknown prompt ${id}@${version}. Known versions: ${prompts[id].map((x) => x.version).join(', ')}`);
  return { ref: `${id}@${version}`, instructions: p.instructions, input: p.input(vars) };
}
