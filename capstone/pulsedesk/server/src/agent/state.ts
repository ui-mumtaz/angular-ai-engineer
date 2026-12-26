import type { ProviderName, ToolCall, ToolResult, ToolStep, Usage } from '../ai/contract.js';
import type { ToolOutcome } from '../tools/tool.js';

export interface ToolTrace { name: string; outcome: ToolOutcome; ms: number }

/** Where the agent is right now. It is always in exactly one of these. */
export type Phase = 'planning' | 'thinking' | 'acting' | 'done';

/** Why a run ended. Every run has exactly one. "answered" and "handed_over" mean: the model was finished. */
export type StopReason = 'answered' | 'handed_over' | 'turn_limit' | 'call_limit' | 'time_limit' | 'token_limit' | 'money_limit' | 'no_progress' | 'too_many_crashes' | 'canceled' | 'cut_off' | 'refused' | 'failed';

/** What can happen in a run. Plain data: an event can be printed, tested, and saved. `ms`: how long this step worked. */
export type AgentEvent = { ms?: number } & (
  | { type: 'planned'; plan: string[]; usage?: Usage }
  | { type: 'asked'; calls: ToolCall[]; items: unknown[]; provider?: ProviderName; usage?: Usage }
  | { type: 'observed'; results: ToolResult[]; trace: ToolTrace[]; handover?: string }
  | { type: 'ended'; stop: StopReason; text: string; usage?: Usage; /** The kind of a provider problem, for example "budget". */ error?: string }
);

/** Everything that we know about one run. No functions and no connections in here. */
export interface AgentState {
  phase: Phase;
  goal: string;
  plan: string[];
  /** The finished rounds: what the model asked for, and what we observed. */
  steps: (ToolStep & { calls: ToolCall[] })[];
  /** The model asked for these calls, and we have no results yet. */
  pending?: { calls: ToolCall[]; items: unknown[]; provider?: ProviderName };
  turns: number;
  trace: ToolTrace[];
  usage: Usage;
  /** Tokens of the last model call: the best guess for the size of the next one. */
  last?: Usage;
  /** Working time. The hours between a crash and the restart don't count. */
  ms: number;
  text: string;
  /** The number of the request that a person will look at. */
  handover?: string;
  stop?: StopReason;
  error?: string;
}

export const startState = (goal: string, plan = false): AgentState =>
  ({ phase: plan ? 'planning' : 'thinking', goal, plan: [], steps: [], turns: 0, trace: [], usage: { inputTokens: 0, outputTokens: 0 }, ms: 0, text: '' });

/** The whole map. An event that isn't listed for a phase is a bug in our code, never something to accept quietly. */
const ALLOWED: Record<Phase, readonly AgentEvent['type'][]> = {
  planning: ['planned', 'ended'],
  thinking: ['asked', 'ended'],
  acting: ['observed', 'ended'],
  done: [],
};

/** Old state + what happened = new state. No model, no network, no clock: the same events always give the same state. */
export function transition(s: AgentState, e: AgentEvent): AgentState {
  if (!ALLOWED[s.phase].includes(e.type)) throw new Error(`"${e.type}" can't happen while the agent is ${s.phase}`);
  const time = { ms: s.ms + (e.ms ?? 0) };
  const paid = 'usage' in e && e.usage ? { ...time, last: e.usage, turns: s.turns + 1, usage: { inputTokens: s.usage.inputTokens + e.usage.inputTokens, outputTokens: s.usage.outputTokens + e.usage.outputTokens } } : time;
  switch (e.type) {
    case 'planned': return { ...s, ...paid, phase: 'thinking', plan: e.plan };
    case 'asked': return { ...s, ...paid, phase: 'acting', pending: { calls: e.calls, items: e.items, provider: e.provider } };
    case 'observed': {
      const { pending, ...rest } = s;
      return { ...rest, ...time, phase: 'thinking', steps: [...s.steps, { items: pending!.items, calls: pending!.calls, results: e.results, provider: pending!.provider }], trace: [...s.trace, ...e.trace], ...(e.handover && { handover: e.handover }) };
    }
    case 'ended': return { ...s, ...paid, phase: 'done', stop: e.stop, text: e.text, ...(e.error && { error: e.error }) };
  }
}
