import type { ChatMessage, ToolProvider, ToolStep, ToolTurn, Usage } from '../ai/contract.js';
import { ProviderError } from '../ai/provider-error.js';
import { runTool, type Tool, type ToolOutcome } from './tool.js';

const INSTRUCTIONS = `You are a concise support assistant for a SaaS product. Answer in at most 4 sentences.
Facts about orders come only from the tools. If a tool returns an error, say what you could not find out. Never guess.`;

export interface ToolTrace { name: string; outcome: ToolOutcome | 'over_limit'; ms: number }
export interface ToolAnswer extends Pick<ToolTurn, 'text' | 'finish'> { turns: number; trace: ToolTrace[]; usage: Usage }

/** Model → our tools → model, until the model answers with text. Both limits count for the whole answer, not for one round. */
export async function answerWithTools(
  provider: ToolProvider, tools: readonly Tool[], customerId: string, messages: ChatMessage[],
  { maxCalls = 5, totalMs = 45_000, toolMs = 10_000, maxOutputTokens = 2_000, left = new AbortController().signal } = {},
): Promise<ToolAnswer> {
  const late = AbortSignal.timeout(totalMs);
  const signal = AbortSignal.any([left, late]);
  const steps: ToolStep[] = [], trace: ToolTrace[] = [];
  const usage: Usage = { inputTokens: 0, outputTokens: 0 };
  try {
    for (let turns = 1; ; turns++) {
      const mayCall = trace.length < maxCalls;
      const turn = await provider.toolTurn({ instructions: INSTRUCTIONS, messages, tools, steps, mayCall, maxOutputTokens }, signal);
      usage.inputTokens += turn.usage?.inputTokens ?? 0;
      usage.outputTokens += turn.usage?.outputTokens ?? 0;
      // Cut off or refused: a half call must never run. And after `mayCall: false`, we are done in any case.
      if (turn.finish !== 'complete' || !turn.calls.length || !mayCall) return { text: turn.text, finish: turn.calls.length && turn.finish === 'complete' ? 'unknown' : turn.finish, turns, trace, usage };
      const room = maxCalls - trace.length;
      const done = await Promise.all(turn.calls.map(async (call, i) => {
        const started = performance.now();
        const r = i < room ? await runTool(tools, call, { customerId, signal }, toolMs) : { outcome: 'over_limit' as const, result: { id: call.id, output: '{"error":"over_limit"}', failed: true } };
        return { ...r, trace: { name: call.name, outcome: r.outcome, ms: Math.round(performance.now() - started) } };
      }));
      trace.push(...done.map((d) => d.trace));
      steps.push({ items: turn.items, results: done.map((d) => d.result) });
    }
  } catch (err) {
    if (late.aborted && !left.aborted) throw new ProviderError('timeout', provider.name);
    throw err;
  }
}
