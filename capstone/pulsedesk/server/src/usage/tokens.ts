import type Anthropic from '@anthropic-ai/sdk';
import type OpenAI from 'openai';
import type { Usage } from '../ai/contract.js';

const extra = (cached: number, written: number) => ({ ...(cached > 0 && { cachedInputTokens: cached }), ...(written > 0 && { cacheWriteTokens: written }) });

/** OpenAI: `input_tokens` is everything. Cached and written tokens are a part of it. */
export function openAiUsage(u: OpenAI.Responses.ResponseUsage | null | undefined): Usage | undefined {
  if (!u) return undefined;
  const d = u.input_tokens_details as OpenAI.Responses.ResponseUsage['input_tokens_details'] | undefined;
  return { inputTokens: u.input_tokens, outputTokens: u.output_tokens, ...extra(d?.cached_tokens ?? 0, d?.cache_write_tokens ?? 0) };
}

/** Claude: `input_tokens` is only the rest. Without this sum, a request with a full cache looks almost free. */
export function claudeUsage(u: Pick<Anthropic.Usage, 'input_tokens' | 'output_tokens' | 'cache_read_input_tokens' | 'cache_creation_input_tokens'>): Usage {
  const cached = u.cache_read_input_tokens ?? 0, written = u.cache_creation_input_tokens ?? 0;
  return { inputTokens: u.input_tokens + cached + written, outputTokens: u.output_tokens, ...extra(cached, written) };
}
