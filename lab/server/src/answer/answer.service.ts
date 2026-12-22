import type { AiProvider, TextResult, Usage } from '../ai/contract.js';

const INSTRUCTIONS = 'You are a concise support assistant for a SaaS product. Answer in at most 3 sentences.';

const add = (a?: Usage, b?: Usage): Usage | undefined =>
  a && b ? { inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens } : (b ?? a);

/** One question, one answer. An empty truncated answer gets exactly one retry with a higher cap; it was already billed. */
export async function answerQuestion(provider: AiProvider, question: string, maxOutputTokens = 1_000): Promise<TextResult & { attempts: number }> {
  const ask = (cap: number) => provider.generateText({ instructions: INSTRUCTIONS, input: question, maxOutputTokens: cap });
  const first = await ask(maxOutputTokens);
  if (first.finish !== 'length' || first.text.trim() !== '') return { ...first, attempts: 1 };
  const second = await ask(maxOutputTokens * 4);
  return { ...second, usage: add(first.usage, second.usage), attempts: 2 }; // both attempts were billed
}
