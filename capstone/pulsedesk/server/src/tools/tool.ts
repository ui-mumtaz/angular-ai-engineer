import type { z } from 'zod';
import type { ToolCall, ToolResult, ToolSpec } from '../ai/contract.js';
import type { Audit } from './audit.js';
import type { Once } from './once.js';
import type { Permission, Who } from './who.js';

/** Everything a tool may know besides its input. It comes from our server, never from the model. */
export interface ToolContext {
  who: Who;
  /** The browser makes one id for each question, and sends the same one again when it retries. */
  requestId: string;
  signal: AbortSignal;
  once: Once;
  audit: Audit;
}

export interface Tool<S extends z.ZodType = z.ZodType> extends ToolSpec {
  input: S;
  /** Required, so nobody can forget the question "who may do this?". */
  needs: Permission;
  /** True: this tool changes something. It runs once per request, and it is never repeated blindly. */
  changes?: true;
  run(input: z.infer<S>, ctx: ToolContext): Promise<unknown>;
  /** What the audit log should point to. */
  ref?(output: unknown): string | undefined;
}

/** Only for the types: `run` gets exactly what `input` describes. */
export const defineTool = <S extends z.ZodType>(tool: Tool<S>) => tool as unknown as Tool;

/** The model only hears about tools that this user may use. `runTool` checks it again. */
export const toolsFor = (who: Who, tools: readonly Tool[]) => tools.filter((t) => who.can.has(t.needs));

/** What went wrong, for our log. The model gets the same code, and never an internal message. */
export type ToolOutcome = 'ok' | 'unknown_tool' | 'forbidden' | 'invalid_arguments' | 'timeout' | 'failed' | 'conflict' | 'unknown_result' | 'over_limit' | 'locked';

/**
 * Runs one call and always returns a result. An error is a result too: the model can correct itself or tell the user,
 * and a call without a result would make the next request invalid. Order: name, permission, JSON, schema, and only then `run`.
 */
export async function runTool(tools: readonly Tool[], call: ToolCall, ctx: ToolContext, toolMs = 10_000): Promise<{ outcome: ToolOutcome; result: ToolResult }> {
  const tool = tools.find((t) => t.name === call.name);
  const answer = (outcome: ToolOutcome, output: unknown, more: { repeated?: boolean; ref?: string } = {}) => {
    ctx.audit({ at: new Date().toISOString(), requestId: ctx.requestId, userId: ctx.who.userId, customerId: ctx.who.customerId, tool: tool?.name ?? '(unknown)', outcome, changes: !!tool?.changes, ...more });
    return { outcome, result: { id: call.id, output: JSON.stringify(output), ...(outcome !== 'ok' && { failed: true }) } };
  };
  if (!tool) return answer('unknown_tool', { error: 'unknown_tool' });
  if (!ctx.who.can.has(tool.needs)) return answer('forbidden', { error: 'forbidden' });
  let raw: unknown;
  try { raw = JSON.parse(call.arguments); } catch { return answer('invalid_arguments', { error: 'invalid_arguments', fields: ['(not JSON)'] }); }
  const input = tool.input.safeParse(raw);
  if (!input.success) return answer('invalid_arguments', { error: 'invalid_arguments', fields: input.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) });
  const slow = AbortSignal.timeout(toolMs);
  const signal = AbortSignal.any([ctx.signal, slow]);
  // The race matters: a tool that ignores the signal must not keep the customer waiting.
  const ended = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  // A change goes on when the customer leaves: stopping it halfway is worse, and the retry wants its result.
  const act = async () => (await tool.run(input.data, { ...ctx, signal: tool.changes ? slow : signal })) ?? { ok: true };
  // Not the id of the call: the model makes a new one for every try. One question changes one thing once per tool.
  const key = JSON.stringify([ctx.who.userId, ctx.requestId, tool.name]);
  const { how, result } = tool.changes ? ctx.once.run(key, JSON.stringify(input.data), act) : { how: 'first', result: act() };
  if (how === 'conflict') return answer('conflict', { error: 'conflict', hint: 'This request already made a change with a different input. Do not call this tool again. Ask the customer to check their orders.' });
  const repeated = how === 'repeated';
  try {
    const output = await Promise.race([result, ended]);
    if ((output as { error?: string }).error === 'locked') return answer('locked', output); // the log must not say "ok" about a change that we have stopped
    return answer('ok', output, { ...(repeated && { repeated }), ...(tool.ref?.(output) && { ref: tool.ref(output) }) });
  } catch (err) {
    result.catch(() => {}); // it may still fail later, when nobody is waiting any more
    if (tool.changes) { // it may have worked: "failed" would be a guess, and it would invite the model to try again
      const r = answer('unknown_result', { error: 'unknown_result', hint: 'It may have worked. Do not call this tool again. Tell the customer to check their orders.' }, repeated ? { repeated } : {});
      ctx.signal.throwIfAborted();
      return r;
    }
    ctx.signal.throwIfAborted(); // the customer left, or the whole answer is out of time
    if (slow.aborted) return answer('timeout', { error: 'timeout' });
    console.error(`[tool] ${tool.name} failed: ${(err as Error)?.name}`); // the name only: a message can contain customer data
    return answer('failed', { error: 'failed' });
  }
}
