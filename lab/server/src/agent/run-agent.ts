import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { AiProvider, ChatMessage, ToolProvider } from '../ai/contract.js';
import { ProviderError } from '../ai/provider-error.js';
import { auditLog, type Audit } from '../tools/audit.js';
import { Once } from '../tools/once.js';
import { runTool, toolsFor, type Tool, type ToolContext } from '../tools/tool.js';
import type { Who } from '../tools/who.js';
import { startState, transition, type AgentEvent, type AgentState, type StopReason } from './state.js';

export type AgentProvider = AiProvider & ToolProvider;

/** Hard limits for one run. They live in our code: the model can't see them, and it can't change them. */
export interface Limits { turns: number; calls: number; ms: number; toolMs: number; maxOutputTokens: number }
export const LIMITS: Limits = { turns: 6, calls: 8, ms: 60_000, toolMs: 10_000, maxOutputTokens: 2_000 };

/** What makes one agent different from another one: its job, its tools, and its limits. */
export interface AgentSpec {
  instructions: string;
  tools: readonly Tool[];
  limits?: Partial<Limits>;
  /** Looks at the output of a call that worked: did it create a request for a person? Then this is its number. */
  handover?(output: unknown): string | undefined;
  /** One extra model call at the start. Measure it: a short job doesn't get better from it. */
  plan?: boolean;
}
export interface RunOptions {
  signal?: AbortSignal;
  requestId?: string;
  once?: Once;
  audit?: Audit;
  /** Called after every step, and awaited before the next one. */
  onEvent?: (event: AgentEvent, state: AgentState) => void | Promise<void>;
}

const Plan = z.object({ steps: z.array(z.string().max(200)).min(1).max(5) });
const PLAN = 'Write a short plan for the task: 1 to 5 steps, each one short sentence. Use only the tools in the list. Do not solve the task yet.';

/** The plan is a suggestion for the model. It isn't a permission: every call is checked, planned or not. */
const messagesOf = (s: AgentState): ChatMessage[] => [{ role: 'user', content: s.plan.length
  ? `${s.goal}\n\nPlan (change it when a result tells you something new):\n${s.plan.map((p, i) => `${i + 1}. ${p}`).join('\n')}` : s.goal }];

/** One for the whole server, so a retry finds the first try. */
const shared = new Once();

/** Think → act → observe, until the run is done. It never throws for a run that went badly: the end is a state with a reason. */
export async function runAgent(provider: AgentProvider, spec: AgentSpec, who: Who, goal: string, o: RunOptions = {}): Promise<AgentState> {
  const limits = { ...LIMITS, ...spec.limits };
  const tools = toolsFor(who, spec.tools);
  const late = AbortSignal.timeout(limits.ms), left = o.signal ?? new AbortController().signal;
  const signal = AbortSignal.any([left, late]);
  const ctx: ToolContext = { who, requestId: o.requestId ?? randomUUID(), signal, once: o.once ?? shared, audit: o.audit ?? auditLog };
  let state = startState(goal, spec.plan);

  /** Does the work of one phase, and says what happened. */
  const work = async (s: AgentState): Promise<AgentEvent> => {
    if (s.phase === 'planning') {
      const input = `Task: ${s.goal}\n\nTools:\n${tools.map((t) => `- ${t.name}: ${t.description}`).join('\n')}`;
      const { data, usage } = await provider.generateStructured({ instructions: PLAN, input, schema: Plan, schemaName: 'plan', maxOutputTokens: limits.maxOutputTokens }, signal);
      return { type: 'planned', plan: data.steps, usage };
    }
    if (s.phase === 'thinking') {
      const limit: StopReason | undefined = s.turns >= limits.turns - 1 ? 'turn_limit' : s.trace.length >= limits.calls ? 'call_limit' : undefined;
      // The last turn is kept for an answer: tools are forbidden, so the customer hears what we have.
      const turn = await provider.toolTurn({ instructions: spec.instructions, messages: messagesOf(s), tools, steps: s.steps, mayCall: !limit, maxOutputTokens: limits.maxOutputTokens }, signal);
      const usage = turn.usage ?? { inputTokens: 0, outputTokens: 0 };
      if (turn.finish !== 'complete') return { type: 'ended', stop: turn.finish === 'blocked' ? 'refused' : 'cut_off', text: turn.text, usage };
      if (!turn.calls.length || limit) return { type: 'ended', stop: s.handover ? 'handed_over' : limit ?? 'answered', text: turn.text, usage };
      return { type: 'asked', calls: turn.calls, items: turn.items, usage };
    }
    const room = limits.calls - s.trace.length;
    const done = await Promise.all(s.pending!.calls.map(async (call, i) => {
      const started = performance.now();
      const r = i < room ? await runTool(spec.tools, call, ctx, limits.toolMs) : { outcome: 'over_limit' as const, result: { id: call.id, output: '{"error":"over_limit"}', failed: true } };
      return { result: r.result, trace: { name: call.name, outcome: r.outcome, ms: Math.round(performance.now() - started) } };
    }));
    const handover = done.filter((d) => d.trace.outcome === 'ok').map((d) => spec.handover?.(JSON.parse(d.result.output))).find(Boolean);
    return { type: 'observed', results: done.map((d) => d.result), trace: done.map((d) => d.trace), ...(handover && { handover }) };
  };

  while (state.phase !== 'done') {
    const event = await work(state).catch((err): AgentEvent => {
      if (!left.aborted && !late.aborted && !(err instanceof ProviderError)) console.error(`[agent] failed: ${(err as Error)?.name}`); // our own bug: visible, without customer data
      return { type: 'ended', stop: left.aborted ? 'canceled' : late.aborted ? 'time_limit' : 'failed', text: '' };
    });
    state = transition(state, event);
    await o.onEvent?.(event, state); // outside of the catch: if this fails, the run must not continue
  }
  return state;
}
