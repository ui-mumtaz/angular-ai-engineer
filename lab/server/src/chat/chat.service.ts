import type { AiProvider, ChatMessage, ModelEvent } from '../ai/contract.js';
import { ProviderError } from '../ai/provider-error.js';

const INSTRUCTIONS = 'You are a concise support assistant for a SaaS product. Answer in at most 4 sentences.';

/**
 * One chat answer as a stream. A total deadline would cut off a long, healthy answer,
 * so we limit the silence instead: time to the first event, then time between two events.
 */
export async function* streamChat(
  provider: AiProvider, messages: ChatMessage[], left: AbortSignal, { firstMs = 30_000, idleMs = 15_000, maxOutputTokens = 2_000 } = {},
): AsyncIterable<ModelEvent> {
  const silent = new AbortController();
  let timer = setTimeout(() => silent.abort(), firstMs);
  try {
    for await (const event of provider.streamText({ instructions: INSTRUCTIONS, messages, maxOutputTokens }, AbortSignal.any([left, silent.signal]))) {
      clearTimeout(timer); // a slow reader must not look like a silent model
      yield event;
      timer = setTimeout(() => silent.abort(), idleMs);
    }
  } catch (err) {
    if (silent.signal.aborted && !left.aborted) throw new ProviderError('timeout', provider.name);
    throw err;
  } finally { clearTimeout(timer); }
}
