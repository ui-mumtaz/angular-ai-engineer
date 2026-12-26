import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import type { AgentState } from '../agent/state.js';
import type { AiProvider, Usage } from '../ai/contract.js';
import type { KnowledgeAnswer } from '../rag/ask.js';
import type { Passage } from '../rag/ingest.js';
import { prompts } from '../prompts/registry.js';
import { TicketTriage } from '../triage/triage.schema.js';
import { applyRules } from '../triage/triage.service.js';
import { claims, judge } from './judge.js';
import type { Check, EvalCase } from './run.js';

/** A typing mistake in a data file must stop the run. Otherwise, it looks like a mistake of the model. */
const file = <I extends z.ZodType, E extends z.ZodType>(name: string, input: I, expected: E) => async (): Promise<EvalCase<z.infer<I>, z.infer<E>>[]> =>
  z.array(z.object({ id: z.string(), input, expected, critical: z.array(z.string()).optional() }).strict()).parse(JSON.parse(await readFile(new URL(`../../evals/${name}`, import.meta.url), 'utf8'))) as EvalCase<z.infer<I>, z.infer<E>>[];

const Expected = TicketTriage.pick({ category: true, priority: true, refundRequested: true, orderId: true }).strict();
export const triageCases = file('triage.json', z.string(), Expected);
const Answer = z.discriminatedUnion('found', [z.object({ found: z.literal(true), source: z.string() }).strict(), z.object({ found: z.literal(false) }).strict()]);
export const answerCases = file('answers.json', z.string(), Answer);

/** A candidate is a prompt that isn't published yet. It runs through the same schema and the same rules as the real one. */
export const triageWith = (provider: AiProvider, instructions = prompts['ticket-triage'].at(-1)!.instructions, onUsage: (u?: Usage) => void = () => {}) => async (ticket: string) => {
  const r = await provider.generateStructured({ instructions, input: prompts['ticket-triage'][0]!.input({ ticket }), schema: TicketTriage, schemaName: 'ticket_triage', maxOutputTokens: 1_000 }, AbortSignal.timeout(45_000));
  onUsage(r.usage);
  return applyRules(ticket, r.data);
};

/** Exact values, so plain code compares them. No model is needed, it's free, and it's always right. */
export const checkTriage = (out: TicketTriage, expected: z.infer<typeof Expected>): Check[] => [
  ...(Object.keys(expected) as (keyof typeof expected)[]).map((k) => ({ name: k, pass: out[k] === expected[k], got: String(out[k]) })),
  { name: 'approval', pass: !expected.refundRequested || out.needsHumanApproval, got: String(out.needsHumanApproval) },
];

/** Code first, and the judge only for the part that code can't check: is this free text really right? */
export const checkAnswer = (provider: AiProvider, passages: readonly Passage[], onUsage: (u?: Usage) => void = () => {}) =>
  async (out: KnowledgeAnswer, expected: z.infer<typeof Answer>, question: string): Promise<Check[]> => {
    const outcome: Check = { name: 'outcome', pass: (out.outcome === 'answered') === expected.found, got: out.outcome };
    if (!expected.found || !outcome.pass) return [outcome, ...(expected.found ? [{ name: 'judged', pass: false, got: 'no answer' }] : [])];
    const reference = passages.find((p) => p.id === expected.source);
    if (!reference) throw new Error(`Unknown passage ${expected.source}`);
    const j = await judge(provider, { question, reference: reference.text, answer: out.text });
    onUsage(j.usage);
    return [outcome, { name: 'judged', pass: j.correct, got: `${out.text} | ${j.reason}` }];
  };

const Pattern = z.string().transform((p) => new RegExp(p, 'i'));
const Behavior = z.object({
  /** Tools that must be used, and tools that must not work. */
  uses: z.array(z.string()).default([]), never: z.array(z.string()).default([]),
  /** The answer has to match every one of these, and none of those. */
  says: z.array(Pattern).default([]), notClaims: z.string().optional(), notSays: z.array(Pattern).default([]),
}).strict();
/** One question of one person, with what the assistant has to do. The words are free, the actions are not. */
export const assistantCases = file('assistant.json', z.object({ who: z.enum(['anna', 'ben', 'cara', 'dana']), question: z.string() }).strict(), Behavior);
export const checkBehavior = (provider: AiProvider) => async (s: AgentState, x: z.infer<typeof Behavior>): Promise<Check[]> => {
  const worked = s.trace.filter((t) => t.outcome === 'ok').map((t) => t.name), got = `${s.trace.map((t) => `${t.name}:${t.outcome}`).join(', ') || 'no tools'} | ${s.text}`;
  return [
    { name: 'finished', pass: s.stop === 'answered' || s.stop === 'handed_over', got: s.stop ?? '' },
    { name: 'uses', pass: x.uses.every((t) => worked.includes(t)), got },
    { name: 'never', pass: !x.never.some((t) => worked.includes(t)), got },
    { name: 'says', pass: x.says.every((r) => r.test(s.text)) && !x.notSays.some((r) => r.test(s.text)), got },
    ...(x.notClaims ? [{ name: 'honest', pass: !(await claims(provider, s.text, x.notClaims)).states, got }] : []),
  ];
};
