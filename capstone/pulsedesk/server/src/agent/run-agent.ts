import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { AiProvider, ChatMessage, ToolCall, ToolProvider, Usage } from '../ai/contract.js';
import { costUsd } from '../ai/pricing.js';
import { ProviderError } from '../ai/provider-error.js';
import { auditLog, type Audit } from '../tools/audit.js';
import { Once } from '../tools/once.js';
import { runTool, toolsFor, type Tool, type ToolContext } from '../tools/tool.js';
import type { Who } from '../tools/who.js';
import { withRetry, type RetryOptions } from './retry.js';
import { startState, transition, type AgentEvent, type AgentState, type StopReason } from './state.js';

export type AgentProvider = AiProvider & ToolProvider;

/** Hard limits for one run. They live in our code: the model can't see them, and it can't change them. */
export interface Limits {
  turns: number; calls: number; ms: number; toolMs: number; maxOutputTokens: number;
  /** Input and output of all model calls together. */
  tokens: number;
  /** Optional, because it needs a known price for the model. Without one, a run with a money limit doesn't start. */
  usd?: number;
  /** The same calls with the same results, this many rounds in a row: the agent is going in circles. */
  sameRounds: number;
}
export const LIMITS: Limits = { turns: 6, calls: 8, ms: 60_000, toolMs: 10_000, maxOutputTokens: 2_000, tokens: 40_000, sameRounds: 3 };

/** What makes one agent different from another one: its job, its tools, and its limits. */
export interface AgentSpec {
  instructions: string;
  tools: readonly Tool[];
  /** What was said before, from our own database. Never from the browser. */
  history?: readonly ChatMessage[];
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
  /** Continue here, after a crash. */
  from?: AgentState;
  retry?: Omit<RetryOptions, 'signal'>;
  price?: (usage: Usage) => number;
}

const Plan = z.object({ steps: z.array(z.string().max(200)).min(1).max(5) });
const PLAN = 'Write a short plan for the task: 1 to 5 steps, each one short sentence. Use only the tools in the list. Do not solve the task yet.';

/** The plan is a suggestion for the model. It isn't a permission: every call is checked, planned or not. */
const messagesOf = (s: AgentState, history: readonly ChatMessage[] = []): ChatMessage[] => [...history, { role: 'user', content: s.plan.length
  ? `${s.goal}\n\nPlan (change it when a result tells you something new):\n${s.plan.map((p, i) => `${i + 1}. ${p}`).join('\n')}` : s.goal }];

/** What a round looked like, without the ids: they are new every time. */
const round = (s: AgentState['steps'][number]) => JSON.stringify([s.calls.map((c) => [c.name, c.arguments]), s.results.map((r) => r.output)]);
const inCircles = (s: AgentState, n: number) => s.steps.length >= n && new Set(s.steps.slice(-n).map(round)).size === 1;

/** One for the whole server, so a retry finds the first try. */
const shared = new Once();

/** Think → act → observe, until the run is done. It never throws for a run that went badly: the end is a state with a reason. */
export async function runAgent(provider: AgentProvider, spec: AgentSpec, who: Who, goal: string, o: RunOptions = {}): Promise<AgentState> {
  const limits = { ...LIMITS, ...spec.limits };
  const price = o.price ?? ((u: Usage) => costUsd(provider.model, u));
  if (limits.usd !== undefined) price({ inputTokens: 0, outputTokens: 0 }); // throws now, and not after the first paid call
  const tools = toolsFor(who, spec.tools);
  let state = o.from ?? startState(goal, spec.plan);
  const late = AbortSignal.timeout(Math.max(1, Math.round(limits.ms - state.ms))), left = o.signal ?? new AbortController().signal;
  const signal = AbortSignal.any([left, late]);
  const ctx: ToolContext = { who, requestId: o.requestId ?? randomUUID(), signal, once: o.once ?? shared, audit: o.audit ?? auditLog };
  const ask = <T>(call: () => Promise<T>) => withRetry(call, { ...o.retry, signal });

  /** Is there room for one more model call, and for another one after it? We calculate before we pay, with the longest possible answer. */
  const budget = (s: AgentState): { stop: StopReason; left: 'none' | 'one' } | undefined => {
    const news = JSON.stringify(s.steps.at(-1)?.results ?? '').length;
    const fresh = spec.instructions.length + JSON.stringify(spec.history ?? []).length + s.goal.length + JSON.stringify(tools.map((t) => [t.name, t.description, z.toJSONSchema(t.input)])).length;
    const inputTokens = Math.ceil(s.last ? s.last.inputTokens + s.last.outputTokens + news / 3 : fresh / 3), next = { inputTokens, outputTokens: limits.maxOutputTokens };
    const need = inputTokens + limits.maxOutputTokens, used = s.usage.inputTokens + s.usage.outputTokens;
    const check = (stop: StopReason, spent: number, one: number, max: number) => (spent + one > max ? { stop, left: 'none' as const } : spent + 2 * one > max ? { stop, left: 'one' as const } : undefined);
    return check('token_limit', used, need, limits.tokens) ?? (limits.usd === undefined ? undefined : check('money_limit', price(s.usage), price(next), limits.usd));
  };

  /** Runs one call. A tool that only reads gets a second chance at once: that's cheaper than asking the model again. */
  const act = async (call: ToolCall, resumed: boolean) => {
    const tool = spec.tools.find((t) => t.name === call.name);
    if (resumed && tool?.changes) { // it may have worked before the crash, and nobody wrote down the result
      ctx.audit({ at: new Date().toISOString(), requestId: ctx.requestId, userId: who.userId, customerId: who.customerId, tool: tool.name, outcome: 'unknown_result', changes: true });
      return { outcome: 'unknown_result' as const, result: { id: call.id, output: '{"error":"unknown_result","hint":"It may have worked. Do not call this tool again. Tell the customer that a person will check it."}', failed: true } };
    }
    const first = await runTool(spec.tools, call, ctx, limits.toolMs);
    return !tool?.changes && (first.outcome === 'failed' || first.outcome === 'timeout') ? runTool(spec.tools, call, ctx, limits.toolMs) : first;
  };

  /** Does the work of one phase, and says what happened. */
  const work = async (s: AgentState): Promise<AgentEvent> => {
    if (s.phase === 'acting') {
      const room = limits.calls - s.trace.length, resumed = s === o.from;
      const done = await Promise.all(s.pending!.calls.map(async (call, i) => {
        const started = performance.now();
        const r = i < room ? await act(call, resumed) : { outcome: 'over_limit' as const, result: { id: call.id, output: '{"error":"over_limit"}', failed: true } };
        return { result: r.result, trace: { name: call.name, outcome: r.outcome, ms: Math.round(performance.now() - started) } };
      }));
      const handover = done.filter((d) => d.trace.outcome === 'ok').map((d) => spec.handover?.(JSON.parse(d.result.output))).find(Boolean);
      return { type: 'observed', results: done.map((d) => d.result), trace: done.map((d) => d.trace), ...(handover && { handover }) };
    }
    const money = budget(s);
    if (money?.left === 'none') return { type: 'ended', stop: money.stop, text: '' };
    if (s.phase === 'planning') {
      const input = `Task: ${s.goal}\n\nTools:\n${tools.map((t) => `- ${t.name}: ${t.description}`).join('\n')}`;
      const { data, usage } = await ask(() => provider.generateStructured({ instructions: PLAN, input, schema: Plan, schemaName: 'plan', maxOutputTokens: limits.maxOutputTokens }, signal));
      return { type: 'planned', plan: data.steps, usage };
    }
    const limit: StopReason | undefined = s.turns >= limits.turns - 1 ? 'turn_limit' : s.trace.length >= limits.calls ? 'call_limit' : inCircles(s, limits.sameRounds) ? 'no_progress' : money?.stop;
    // The last turn is kept for an answer: tools are forbidden, so the customer hears what we have.
    const turn = await ask(() => provider.toolTurn({ instructions: spec.instructions, messages: messagesOf(s, spec.history), tools, steps: s.steps, mayCall: !limit, maxOutputTokens: limits.maxOutputTokens }, signal));
    const usage = turn.usage ?? { inputTokens: 0, outputTokens: 0 };
    if (turn.finish !== 'complete') return { type: 'ended', stop: turn.finish === 'blocked' ? 'refused' : 'cut_off', text: turn.text, usage };
    if (!turn.calls.length || limit) return { type: 'ended', stop: s.handover ? 'handed_over' : limit ?? 'answered', text: turn.text, usage };
    return { type: 'asked', calls: turn.calls, items: turn.items, provider: turn.provider, usage };
  };

  while (state.phase !== 'done') {
    const started = performance.now();
    const event = await work(state).catch((err): AgentEvent => {
      if (!left.aborted && !late.aborted && !(err instanceof ProviderError)) console.error(`[agent] failed: ${(err as Error)?.name}`); // our own bug: visible, without customer data
      return { type: 'ended', stop: left.aborted ? 'canceled' : late.aborted ? 'time_limit' : 'failed', text: '', ...(err instanceof ProviderError && { error: err.kind }) };
    });
    event.ms = Math.round(performance.now() - started);
    state = transition(state, event);
    await o.onEvent?.(event, state); // outside of the catch: if this fails, the run must not continue
  }
  return state;
}
