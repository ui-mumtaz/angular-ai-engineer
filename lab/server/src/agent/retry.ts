import { setTimeout as sleep } from 'node:timers/promises';
import { canTryAnother, ProviderError } from '../ai/provider-error.js';

export interface RetryOptions {
  /** All tries together, the first one included. */
  tries?: number;
  baseMs?: number;
  signal?: AbortSignal;
  onRetry?: (tried: number, waitMs: number, why: string) => void;
}

/**
 * Tries again only when waiting can help: the provider is busy, slow or down. Our own mistakes fail at once.
 * The wait doubles each time, with some luck in it, so a thousand servers don't come back in the same second.
 * Only one layer may do this: build the provider with `maxRetries: 0`, or its tries and ours are multiplied.
 */
export async function withRetry<T>(work: () => Promise<T>, { tries = 3, baseMs = 500, signal, onRetry }: RetryOptions = {}): Promise<T> {
  for (let tried = 1; ; tried++) {
    try { return await work(); } catch (err) {
      if (!(err instanceof ProviderError) || !canTryAnother(err) || tried >= tries || signal?.aborted) throw err;
      const waitMs = Math.round(baseMs * 2 ** (tried - 1) * (0.5 + Math.random() / 2));
      onRetry?.(tried, waitMs, err.kind);
      await sleep(waitMs, undefined, { signal });
    }
  }
}
