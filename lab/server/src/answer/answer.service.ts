import type { AiProvider, TextResult, Usage } from '../ai/contract.js';
import { ProviderError } from '../ai/provider-error.js';

const INSTRUCTIONS = 'You are a concise support assistant for a SaaS product. Answer in at most 3 sentences.';

const add = (a?: Usage, b?: Usage): Usage | undefined =>
  a && b ? { inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens } : (b ?? a);

/** One question, one answer, one deadline for everything: SDK retries and our own second attempt included. */
export async function answerQuestion(
  provider: AiProvider, question: string, { maxOutputTokens = 1_000, deadlineMs = 45_000 } = {},
): Promise<TextResult & { attempts: number }> {
  const deadline = AbortSignal.timeout(deadlineMs);
  const ask = (cap: number) => provider.generateText({ instructions: INSTRUCTIONS, input: question, maxOutputTokens: cap }, deadline);
  try {
    const first = await ask(maxOutputTokens);
    if (first.finish !== 'length' || first.text.trim() !== '') return { ...first, attempts: 1 };
    // Empty and truncated: the cap went on reasoning. One retry with more room, never a loop.
    const second = await ask(maxOutputTokens * 4);
    return { ...second, usage: add(first.usage, second.usage), attempts: 2 }; // both attempts were billed
  } catch (err) {
    if (deadline.aborted) throw new ProviderError('timeout', provider.name);
    throw err;
  }
}
