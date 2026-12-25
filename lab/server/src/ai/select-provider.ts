import type { AiProvider, ClientOptions, ProviderName } from './contract.js';
import type { AppConfig } from '../config.js';
import { ClaudeProvider } from './claude.provider.js';
import { FallbackProvider } from './fallback.provider.js';
import { MockClaudeProvider } from './mock-claude.provider.js';
import { OpenAiProvider } from './openai.provider.js';
import { tracedFetch } from '../telemetry/traced.provider.js';
import { BreakerProvider } from '../usage/breaker.provider.js';
import { MOCK_TRIAGE } from '../triage/triage.schema.js';

/** The only place that knows which class belongs to which name. loadConfig() already guaranteed the keys. */
const build: Record<ProviderName, (c: AppConfig, o?: ClientOptions) => AiProvider> = {
  openai: (c, o) => new OpenAiProvider(c.OPENAI_MODEL, c.OPENAI_API_KEY!.reveal(), o),
  claude: (c, o) => new ClaudeProvider(c.ANTHROPIC_MODEL, c.ANTHROPIC_API_KEY!.reveal(), o),
  'claude-mock': () => new MockClaudeProvider(MOCK_TRIAGE),
};

/** The whole request has 45 s. Two attempts of 10 s leave time for the second provider; the default (3 × 30 s) would leave none. */
export const FIRST: ClientOptions = { fetch: tracedFetch(), timeoutMs: 10_000, maxRetries: 1 };

/** Provider selection is backend configuration, never a browser decision. */
export function selectProvider(config: AppConfig): AiProvider {
  if (!config.AI_FALLBACK) return build[config.AI_PROVIDER](config, { fetch: tracedFetch() });
  const first = new BreakerProvider(build[config.AI_PROVIDER](config, FIRST), { onChange: (open) => console.warn(`[breaker] provider=${config.AI_PROVIDER} ${open ? 'open' : 'closed'}`) });
  return new FallbackProvider(first, build[config.AI_FALLBACK](config, { fetch: tracedFetch(), maxRetries: 1 }),
    (e, to) => console.warn(`[fallback] from=${e.provider} kind=${e.kind} status=${e.status ?? '-'} to=${to.name}`));
}
