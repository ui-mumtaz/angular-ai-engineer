import type { ChatMessage } from './contract.js';

/** Counts the tokens of a full request (instructions + messages). Injected, so tests need no network. */
export type CountTokens = (instructions: string, messages: ChatMessage[]) => Promise<number>;

export interface BudgetResult {
  messages: ChatMessage[];
  inputTokens: number;
  dropped: number;
}

export class ContextBudgetError extends Error {}

/**
 * Keep the newest messages that fit in `maxInputTokens`. The oldest turns go first; the latest message always stays.
 * Binary search keeps the number of counting calls at O(log n).
 */
export async function fitToBudget(
  count: CountTokens, instructions: string, messages: ChatMessage[], maxInputTokens: number,
): Promise<BudgetResult> {
  if (messages.length === 0) throw new RangeError('at least one message is required');
  const from = async (start: number) => {
    const kept = messages.slice(start);
    return { messages: kept, inputTokens: await count(instructions, kept), dropped: start };
  };
  const all = await from(0);
  if (all.inputTokens <= maxInputTokens) return all;

  let best = await from(messages.length - 1);
  if (best.inputTokens > maxInputTokens) {
    throw new ContextBudgetError(`The latest message alone needs ${best.inputTokens} tokens; the budget is ${maxInputTokens}`);
  }
  let lo = 1, hi = messages.length - 2; // smallest start index that still fits
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const candidate = await from(mid);
    if (candidate.inputTokens <= maxInputTokens) { best = candidate; hi = mid - 1; } else lo = mid + 1;
  }
  return best;
}
