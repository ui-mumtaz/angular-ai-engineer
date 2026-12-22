import type { AiProvider, TextResult, Usage } from '../ai/contract.js';
import { ProviderError } from '../ai/provider-error.js';
import { articles } from '../prompts/help-articles.js';
import { renderPrompt } from '../prompts/registry.js';
import type { SupportVars } from '../prompts/support-answer.js';

/** Demo customer. Sign-in replaces it later; it must never come from the request body. */
const DEMO_CUSTOMER: SupportVars['customer'] = { plan: 'Starter', seatsUsed: 3 };

const add = (a?: Usage, b?: Usage): Usage | undefined =>
  a && b ? { inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens } : (b ?? a);

/** One question, one answer, one deadline for everything: SDK retries and our own second attempt included. */
export async function answerQuestion(
  provider: AiProvider, question: string, { maxOutputTokens = 1_000, deadlineMs = 45_000, promptVersion = 3 } = {},
): Promise<TextResult & { attempts: number; prompt: string }> {
  const prompt = renderPrompt('support-answer', promptVersion, { question, customer: DEMO_CUSTOMER, articles });
  const deadline = AbortSignal.timeout(deadlineMs);
  const ask = (cap: number) => provider.generateText({ instructions: prompt.instructions, input: prompt.input, maxOutputTokens: cap }, deadline);
  try {
    const first = await ask(maxOutputTokens);
    if (first.finish !== 'length' || first.text.trim() !== '') return { ...first, attempts: 1, prompt: prompt.ref };
    // Empty and truncated: the cap went on reasoning. One retry with more room, never a loop.
    const second = await ask(maxOutputTokens * 4);
    return { ...second, usage: add(first.usage, second.usage), attempts: 2, prompt: prompt.ref }; // both attempts were billed
  } catch (err) {
    if (deadline.aborted) throw new ProviderError('timeout', provider.name);
    throw err;
  }
}
