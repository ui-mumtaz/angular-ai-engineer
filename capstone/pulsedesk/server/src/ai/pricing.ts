/** USD per 1M tokens, copied from the provider's pricing page. Prices change: re-check `verifiedOn` before trusting them. */
export interface ModelSpec {
  verifiedOn: string;
  contextWindow: number;
  maxInput: number;
  maxOutput: number;
  price: { input: number; cachedInput: number; cacheWrite: number; output: number };
  /** Above this many input tokens the whole request is billed at the long-context rate. */
  longContext?: { above: number; inputMultiplier: number; outputMultiplier: number };
}

export const MODELS: Record<string, ModelSpec> = {
  'gpt-6-luna': {
    verifiedOn: '2026-12-22',
    contextWindow: 1_050_000,
    maxInput: 922_000,
    maxOutput: 128_000,
    price: { input: 0.1, cachedInput: 0.01, cacheWrite: 0.125, output: 0.5 },
    longContext: { above: 272_000, inputMultiplier: 2, outputMultiplier: 1.5 },
  },
  'text-embedding-3-small': { verifiedOn: '2026-12-26', contextWindow: 8_192, maxInput: 8_192, maxOutput: 0, price: { input: 0.02, cachedInput: 0.02, cacheWrite: 0.02, output: 0 } }, // for the search; many texts in one request
  'claude-haiku-5-5': {
    verifiedOn: '2026-12-25',
    contextWindow: 1_000_000,
    maxInput: 1_000_000,
    maxOutput: 128_000,
    price: { input: 0.1, cachedInput: 0.01, cacheWrite: 0.125, output: 0.5 }, // cacheWrite: for 5 minutes
    longContext: { above: 100_000, inputMultiplier: 5, outputMultiplier: 5 },
  },
};

export interface BilledUsage {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number;
  cacheWriteTokens?: number;
}

/** Cost of one request in USD. Reasoning tokens are already inside outputTokens. */
export function costUsd(model: string, u: BilledUsage): number {
  const spec = MODELS[model];
  if (!spec) throw new Error(`No pricing for model "${model}": add it to MODELS with a verified date`);
  const long = spec.longContext && u.inputTokens > spec.longContext.above ? spec.longContext : undefined;
  const cached = u.cachedInputTokens ?? 0;
  const written = u.cacheWriteTokens ?? 0;
  const plain = u.inputTokens - cached - written;
  if (plain < 0) throw new RangeError('cached + written tokens cannot exceed input tokens');
  const input = plain * spec.price.input + cached * spec.price.cachedInput + written * spec.price.cacheWrite;
  const output = u.outputTokens * spec.price.output;
  return (input * (long?.inputMultiplier ?? 1) + output * (long?.outputMultiplier ?? 1)) / 1_000_000;
}
