import type { z } from 'zod';
import type { ToolCall, ToolResult, ToolSpec } from '../ai/contract.js';

/** Who is asking. It comes from our server, never from the model and never from the browser's text. */
export interface ToolContext {
  customerId: string;
  signal: AbortSignal;
}

export interface Tool<S extends z.ZodType = z.ZodType> extends ToolSpec {
  input: S;
  run(input: z.infer<S>, ctx: ToolContext): Promise<unknown>;
}

/** Only for the types: `run` gets exactly what `input` describes. */
export const defineTool = <S extends z.ZodType>(tool: Tool<S>) => tool as unknown as Tool;

/** What went wrong, for our log. The model gets the same code, and never an internal message. */
export type ToolOutcome = 'ok' | 'unknown_tool' | 'invalid_arguments' | 'timeout' | 'failed';

/**
 * Runs one call and always returns a result. An error is a result too: the model can correct itself or tell the user,
 * and a call without a result would make the next request invalid.
 */
export async function runTool(tools: readonly Tool[], call: ToolCall, ctx: ToolContext, toolMs = 10_000): Promise<{ outcome: ToolOutcome; result: ToolResult }> {
  const answer = (outcome: ToolOutcome, output: unknown) => ({ outcome, result: { id: call.id, output: JSON.stringify(output), ...(outcome !== 'ok' && { failed: true }) } });
  const tool = tools.find((t) => t.name === call.name);
  if (!tool) return answer('unknown_tool', { error: 'unknown_tool' });
  let raw: unknown;
  try { raw = JSON.parse(call.arguments); } catch { return answer('invalid_arguments', { error: 'invalid_arguments', fields: ['(not JSON)'] }); }
  const input = tool.input.safeParse(raw);
  if (!input.success) return answer('invalid_arguments', { error: 'invalid_arguments', fields: input.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) });
  const slow = AbortSignal.timeout(toolMs);
  const signal = AbortSignal.any([ctx.signal, slow]);
  // The race matters: a tool that ignores the signal must not keep the customer waiting.
  const ended = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  try { return answer('ok', (await Promise.race([tool.run(input.data, { ...ctx, signal }), ended])) ?? { ok: true }); }
  catch (err) {
    ctx.signal.throwIfAborted(); // the customer left, or the whole answer is out of time
    if (slow.aborted) return answer('timeout', { error: 'timeout' });
    console.error(`[tool] ${tool.name} failed: ${(err as Error)?.name}`); // the name only: a message can contain customer data
    return answer('failed', { error: 'failed' });
  }
}
